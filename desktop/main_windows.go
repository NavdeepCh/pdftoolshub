package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

const root = `Software\Classes\SystemFileAssociations\.pdf\shell\PDFToolsHub`
const uninstall = `Software\Microsoft\Windows\CurrentVersion\Uninstall\PDFToolsHub`

var dir = filepath.Join(os.Getenv("LOCALAPPDATA"), "PDFToolsHub")
var app = filepath.Join(dir, "PDFToolsHub.exe")
var start = filepath.Join(os.Getenv("APPDATA"), `Microsoft\Windows\Start Menu\Programs\PDFToolsHub.exe`)
var history = filepath.Join(dir, "usage.json")

func ptr(s string) *uint16 { p, _ := windows.UTF16PtrFromString(s); return p }
func dialog(s string, flags uint32) int32 {
	r, _ := windows.MessageBox(0, ptr(s), ptr("PDFToolsHub"), flags)
	return r
}
func set(path string, values map[string]string) error {
	k, _, e := registry.CreateKey(registry.CURRENT_USER, path, registry.ALL_ACCESS)
	if e != nil {
		return e
	}
	defer k.Close()
	for n, v := range values {
		if e = k.SetStringValue(n, v); e != nil {
			return e
		}
	}
	return nil
}
func remove(path string) error {
	k, e := registry.OpenKey(registry.CURRENT_USER, path, registry.READ)
	if errors.Is(e, registry.ErrNotExist) {
		return nil
	}
	if e != nil {
		return e
	}
	keys, e := k.ReadSubKeyNames(-1)
	k.Close()
	if e != nil {
		return e
	}
	for _, key := range keys {
		if e = remove(path + `\` + key); e != nil {
			return e
		}
	}
	return registry.DeleteKey(registry.CURRENT_USER, path)
}
func load() Usage { var u Usage; b, _ := os.ReadFile(history); json.Unmarshal(b, &u); return u }
func menu(u Usage) error {
	if e := set(root, map[string]string{"MUIVerb": "PDFToolsHub", "SubCommands": "", "Icon": app, "MultiSelectModel": "Document"}); e != nil {
		return e
	}
	freq, recent := u.shortcuts()
	for i := 0; i < 10; i++ {
		key := fmt.Sprintf(`%s\shell\action%02d`, root, i)
		var id, label string
		switch {
		case i < 4:
			id = freq[i]
			label = "Frequent - "
			if contains(recent, id) {
				label = "Frequent + recent - "
			}
		case i < 7:
			if i-4 >= len(recent) || contains(freq, recent[i-4]) {
				if e := remove(key); e != nil {
					return e
				}
				continue
			}
			id = recent[i-4]
			label = "Recent - "
		default:
			id = []string{"merge", "compress", "batch"}[i-7]
			if contains(freq, id) {
				if e := remove(key); e != nil {
					return e
				}
				continue
			}
		}
		label += tools[id].Name
		if u.Count[id] > 0 {
			label += fmt.Sprintf(" (%d)", u.Count[id])
		}
		if e := set(key, map[string]string{"MUIVerb": label, "MultiSelectModel": "Document"}); e != nil {
			return e
		}
		if e := set(key+`\command`, map[string]string{"": `"` + app + `" --open ` + id + ` "%1"`}); e != nil {
			return e
		}
	}
	return nil
}
func contains(ids []string, id string) bool {
	for _, s := range ids {
		if s == id {
			return true
		}
	}
	return false
}
func record(id string) {
	if _, e := os.Stat(app); e != nil {
		return
	}
	u := load()
	u.record(id)
	data, _ := json.Marshal(u)
	if os.WriteFile(history, data, 0600) == nil {
		menu(u)
	}
}
func launch(url string) error {
	for _, base := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		exe := filepath.Join(os.Getenv(base), `Microsoft\Edge\Application\msedge.exe`)
		if _, e := os.Stat(exe); e == nil {
			return exec.Command(exe, "--app="+url).Start()
		}
	}
	return errors.New("Microsoft Edge is required.")
}

// Explorer's Document model may invoke one process per selected PDF.
// Queue only for the short selection interval; consume the paths before opening the editor.
func gather(id string, paths []string) ([]string, error) {
	if id != "merge" && id != "compare" && id != "batch" {
		return paths, nil
	}
	queue := filepath.Join(dir, "selection-"+id)
	if e := os.MkdirAll(queue, 0700); e != nil {
		return nil, e
	}
	f, e := os.CreateTemp(queue, "pending-")
	if e != nil {
		return nil, e
	}
	e = json.NewEncoder(f).Encode(paths)
	f.Close()
	if e != nil {
		os.Remove(f.Name())
		return nil, e
	}
	if e = os.Rename(f.Name(), f.Name()+".ready"); e != nil {
		return nil, e
	}
	h, e := windows.CreateMutex(nil, false, ptr("Local\\PDFToolsHub-"+id))
	if h != 0 {
		defer windows.CloseHandle(h)
	}
	if errors.Is(e, windows.ERROR_ALREADY_EXISTS) {
		return nil, nil
	}
	if e != nil {
		return nil, e
	}
	time.Sleep(950 * time.Millisecond)
	entries, e := os.ReadDir(queue)
	if e != nil {
		return nil, e
	}
	var result []string
	for _, entry := range entries {
		path := filepath.Join(queue, entry.Name())
		info, err := entry.Info()
		if err != nil {
			continue
		}
		if time.Since(info.ModTime()) > 10*time.Second {
			os.Remove(path)
			continue
		}
		if !strings.HasSuffix(path, ".ready") {
			continue
		}
		data, err := os.ReadFile(path)
		os.Remove(path)
		if err != nil {
			return nil, err
		}
		var group []string
		if err = json.Unmarshal(data, &group); err != nil {
			return nil, err
		}
		result = append(result, group...)
	}
	return result, nil
}
func run() error {
	self, e := os.Executable()
	if e != nil {
		return e
	}
	args := os.Args[1:]
	if len(args) == 1 && args[0] == "--uninstall" {
		if dialog("Remove PDFToolsHub, Explorer shortcuts and tool history?", windows.MB_YESNO) != 6 {
			return nil
		}
		if e = remove(root); e != nil {
			return e
		}
		if e = remove(uninstall); e != nil {
			return e
		}
		os.Remove(start)
		os.Remove(history)
		for _, id := range []string{"merge", "compare", "batch"} {
			os.RemoveAll(filepath.Join(dir, "selection-"+id))
		}
		// Delete the running binary after Windows releases it.
		cmd := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command", fmt.Sprintf(`Wait-Process -Id %d -ErrorAction SilentlyContinue; Remove-Item -LiteralPath (Join-Path $env:LOCALAPPDATA 'PDFToolsHub\PDFToolsHub.exe') -Force`, os.Getpid()))
		cmd.SysProcAttr = &windows.SysProcAttr{HideWindow: true}
		return cmd.Start()
	}
	if len(args) >= 3 && args[0] == "--open" {
		id := args[1]
		if _, ok := tools[id]; !ok {
			return errors.New("Unknown PDF action")
		}
		paths, err := gather(id, args[2:])
		if err != nil || len(paths) == 0 {
			return err
		}
		return serve(id, paths, launch, record)
	}
	if !strings.EqualFold(self, app) && !strings.EqualFold(self, start) {
		if dialog("Install PDFToolsHub for this Windows account? Adds a Start menu entry and a PDF right-click submenu. Remembers frequent and recent tools. Requires Microsoft Edge.", windows.MB_YESNO) != 6 {
			return nil
		}
		if e = os.MkdirAll(dir, 0700); e != nil {
			return e
		}
		data, err := os.ReadFile(self)
		if err != nil {
			return err
		}
		if e = os.WriteFile(app, data, 0700); e != nil {
			return e
		}
		if e = set(uninstall, map[string]string{"DisplayName": "PDFToolsHub", "DisplayVersion": "0.1.0", "UninstallString": `"` + app + `" --uninstall`, "DisplayIcon": app}); e != nil {
			return e
		}
		if e = menu(load()); e != nil {
			return e
		}
		if e = os.MkdirAll(filepath.Dir(start), 0700); e != nil {
			return e
		}
		os.Remove(start)
		if e = os.Link(app, start); e != nil {
			return e
		}
	}
	return serve("", nil, launch, record)
}
func main() {
	if err := run(); err != nil {
		dialog(err.Error(), windows.MB_ICONERROR)
	}
}

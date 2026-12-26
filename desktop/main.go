package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed site.zip
var site []byte

//go:embed tools.json
var catalog []byte

type Tool struct{ Name, Path string }

var tools map[string]Tool

func init() {
	if err := json.Unmarshal(catalog, &tools); err != nil {
		panic(err)
	}
}

type Usage struct {
	Count  map[string]int
	Recent []string
}

func (u *Usage) record(id string) {
	if u.Count == nil {
		u.Count = map[string]int{}
	}
	u.Count[id]++
	u.Recent = append([]string{id}, slices.DeleteFunc(u.Recent, func(x string) bool { return x == id })...)
	if len(u.Recent) > 8 {
		u.Recent = u.Recent[:8]
	}
}
func (u Usage) shortcuts() ([]string, []string) {
	ids := []string{"merge", "compress", "split", "pdfword", "pdfjpg", "rotate", "extract", "organize", "protect", "ocr", "batch", "compare", "pdfpng", "text", "sign", "watermark", "numbers", "crop", "metadata", "edittext", "annotate", "redact", "unlock", "repair", "forms", "certsign", "extractimages", "delete", "pdfexcel", "pdfppt", "preview"}
	recent := []string{}
	for _, id := range u.Recent {
		if slices.Contains(ids, id) && !slices.Contains(recent, id) {
			recent = append(recent, id)
			if len(recent) == 3 {
				break
			}
		}
	}
	slices.SortStableFunc(ids, func(a, b string) int { return u.Count[b] - u.Count[a] })
	return ids[:4], recent
}
func check(paths []string) error {
	var size int64
	for _, path := range paths {
		if !strings.EqualFold(filepath.Ext(path), ".pdf") || !filepath.IsAbs(path) {
			return errors.New("Choose local PDF files.")
		}
		info, err := os.Stat(path)
		if err != nil {
			return err
		}
		if !info.Mode().IsRegular() {
			return errors.New("Choose a regular PDF file.")
		}
		size += info.Size()
	}
	if len(paths) > 60 || size > 200*1024*1024 {
		return errors.New("Choose up to 60 PDFs totaling 200 MB.")
	}
	return nil
}
func serve(id string, paths []string, launch func(string) error, used func(string)) error {
	if err := check(paths); err != nil {
		return err
	}
	if len(paths) > 1 && id != "merge" && id != "batch" && id != "compare" {
		return errors.New("For multiple PDFs choose Merge, Compare or Batch processing.")
	}
	if id == "compare" && len(paths) > 2 {
		return errors.New("Select two PDFs for comparison.")
	}
	z, err := zip.NewReader(bytes.NewReader(site), int64(len(site)))
	if err != nil {
		return err
	}
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	defer ln.Close()
	token := make([]byte, 24)
	if _, err = rand.Read(token); err != nil {
		return err
	}
	host := ln.Addr().String()
	prefix := "/" + hex.EncodeToString(token) + "/"
	origin := "http://" + host
	names := make([]string, len(paths))
	for i, p := range paths {
		names[i] = filepath.Base(p)
	}
	var last atomic.Int64
	last.Store(time.Now().Unix())
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || !strings.HasPrefix(r.URL.Path, prefix) || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
			http.NotFound(w, r)
			return
		}
		key := strings.TrimPrefix(r.URL.Path, prefix)
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		last.Store(time.Now().Unix())
		if r.Method == "POST" && strings.HasPrefix(key, "used/") && r.Header.Get("Origin") == origin {
			tool := strings.TrimPrefix(key, "used/")
			if _, ok := tools[tool]; ok {
				used(tool)
				w.WriteHeader(204)
				return
			}
		}
		if r.Method != "GET" {
			http.Error(w, "Method not allowed", 405)
			return
		}
		if key == "selection" {
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(names)
			return
		}
		if key == "ping" {
			w.WriteHeader(204)
			return
		}
		if strings.HasPrefix(key, "input/") {
			i, e := strconv.Atoi(strings.TrimPrefix(key, "input/"))
			if e != nil || i < 0 || i >= len(paths) {
				http.NotFound(w, r)
				return
			}
			f, e := os.Open(paths[i])
			if e != nil {
				http.NotFound(w, r)
				return
			}
			defer f.Close()
			w.Header().Set("Content-Type", "application/pdf")
			w.Header().Set("Content-Disposition", "attachment")
			io.Copy(w, f)
			return
		}
		if key == "" {
			key = "index.html"
		}
		data, e := fs.ReadFile(z, key)
		if e != nil {
			http.NotFound(w, r)
			return
		}
		if strings.HasSuffix(key, ".html") {
			data = bytes.Replace(data, []byte("<head>"), []byte(`<head><meta name="desktop-session" content="1">`), 1)
		}
		if strings.HasSuffix(key, ".js") || strings.HasSuffix(key, ".mjs") {
			w.Header().Set("Content-Type", "text/javascript")
		}
		if strings.HasSuffix(key, ".css") {
			w.Header().Set("Content-Type", "text/css")
		}
		if strings.HasSuffix(key, ".wasm") {
			w.Header().Set("Content-Type", "application/wasm")
		}
		http.ServeContent(w, r, key, time.Time{}, bytes.NewReader(data))
	})
	server := http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second}
	start := origin + prefix + tools[id].Path
	if len(paths) > 0 {
		start += "?selected=1"
	}
	done := make(chan error, 1)
	go func() { done <- server.Serve(ln) }()
	defer server.Close()
	if err := launch(start); err != nil {
		return fmt.Errorf("Could not launch Microsoft Edge: %w", err)
	}
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		select {
		case err := <-done:
			return err
		case <-ticker.C:
			if time.Now().Unix()-last.Load() > 300 {
				return nil
			}
		}
	}
}

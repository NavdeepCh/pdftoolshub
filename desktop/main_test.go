package main

import (
	"fmt"
	"os"
	"slices"
	"testing"
)

func TestRank(t *testing.T) {
	u := Usage{}
	for _, id := range []string{"rotate", "rotate", "ocr", "protect", "ocr"} {
		u.record(id)
	}
	f, r := u.shortcuts()
	if !slices.Equal(r, []string{"ocr", "protect", "rotate"}) || !slices.Contains(f, "ocr") || !slices.Contains(f, "rotate") {
		t.Fatal(f, r)
	}
	if len(tools) != 35 {
		t.Fatal(len(tools))
	}
}
func TestLocal(t *testing.T) {
	if os.Getenv("TEST_SELECTION") == "" {
		t.Skip()
	}
	err := serve("merge", []string{os.Getenv("TEST_SELECTION"), os.Getenv("TEST_SELECTION")}, func(s string) error { fmt.Println(s); return nil }, func(s string) { fmt.Println("Used", s) })
	if err != nil {
		t.Fatal(err)
	}
}

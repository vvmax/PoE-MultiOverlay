package main

import (
	"path"
	"strings"
)

func isPoE(image, title string) bool {
	image = strings.ToLower(strings.ReplaceAll(image, `\`, "/"))
	switch path.Base(image) {
	case "pathofexile.exe", "pathofexile_x64.exe",
		"pathofexilesteam.exe", "pathofexile_x64steam.exe",
		"pathofexileepic.exe", "pathofexile_x64epic.exe":
	default:
		return false
	}
	if strings.Contains(image, "/path of exile 2/") {
		return false
	}
	title = strings.ToLower(strings.TrimSpace(title))
	return title == "path of exile" || strings.HasPrefix(title, "path of exile:") ||
		(title == "" && strings.Contains(image, "/path of exile/"))
}

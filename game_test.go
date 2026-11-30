package main

import "testing"

func TestRecognizesPoEForeground(t *testing.T) {
	tests := []struct {
		exe, title string
		want       bool
	}{
		{`C:\Games\Path of Exile\PathOfExile.exe`, "Path of Exile", true},
		{`C:\SteamLibrary\steamapps\common\Path of Exile\PathOfExileSteam.exe`, "", true},
		{`D:\Games\Custom\PathOfExile_x64Steam.exe`, "Path of Exile", true},
		{`D:\Games\Custom\PathOfExile_x64Epic.exe`, "Path of Exile: Covens", true},
		{`C:\Games\Path of Exile 2\PathOfExileSteam.exe`, "Path of Exile", false},
		{`D:\Games\Custom\PathOfExile_x64.exe`, "Path of Exile 2", false},
		{`D:\Games\Custom\PathOfExile2.exe`, "Path of Exile", false},
		{`C:\Browser\Browser.exe`, "Path of Exile", false},
	}
	for _, tc := range tests {
		if got := isPoE(tc.exe, tc.title); got != tc.want {
			t.Errorf("isPoE(%q, %q) = %t; want %t", tc.exe, tc.title, got, tc.want)
		}
	}
}

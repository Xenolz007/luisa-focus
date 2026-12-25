#!/bin/bash
"/c/Program Files/Blender Foundation/Blender 4.4/blender.exe" -b --python-exit-code 1 -P "$1" -- "${@:2}" 2>&1 | grep -vE "^Fra:|^Blender|quit|^$|Saved|Time:|^Read" | tail -15

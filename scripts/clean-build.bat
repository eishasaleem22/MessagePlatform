@echo off
REM Clean build script for Windows

echo Cleaning build artifacts...
if exist .next rmdir /s /q .next
if exist dist rmdir /s /q dist
if exist out rmdir /s /q out

echo Build cleaned successfully!

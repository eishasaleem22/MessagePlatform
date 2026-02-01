#!/bin/bash

echo "Installing LockTalk Desktop dependencies..."
npm install

echo "Installing Electron build tools..."
npm install --save-dev electron-builder

echo ""
echo "Installation complete!"
echo ""
echo "To start development:"
echo "  npm run dev"
echo ""
echo "To build for production:"
echo "  npm run dist"

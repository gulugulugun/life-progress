#!/bin/bash

# 后端构建
echo "Building server..."
cd server
npm install
npm run build

# 前端构建
echo "Building frontend..."
cd ..
npm install
npm run build

echo "Deployment preparation complete."

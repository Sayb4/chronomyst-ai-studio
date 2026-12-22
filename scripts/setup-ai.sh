#!/bin/bash
set -e
echo 'Setting up ChronoMyst AI Studio...'
echo 'Installing dependencies...'
pm install
echo 'Build project...'
pm run build
echo 'Setup complete!'

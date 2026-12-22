#!/bin/bash
echo 'Installing ChronoMyst AI Studio...'
which node || (curl -fsSL https://nodejs.org/dist/v20.0.0/node-v20.0.0-linux-x64.tar.xz | tar -xJ -C /usr/local --strip-components=1)
which npm || (which curl && curl -fsSL https://registry.npmjs.com/npm/install | sh)
npm install

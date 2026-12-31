#!/bin/bash
# Compila il motore in WebAssembly: motore.wasm, lo stesso file per il programma e per il browser.
# Serve zig:  pip install ziglang --break-system-packages
cd "$(dirname "$0")"
{ echo '// Fatto da compila.sh con mazzi_approvati.txt: non cambiarlo a mano'; echo 'static const char* MAZZI_TESTO = R"MAZZI('; cat mazzi_approvati.txt; echo ')MAZZI";'; echo 'static const char* CORREZIONI_TESTO = R"MAZZI('; cat correzioni_carte.txt; echo ')MAZZI";'; } > mazzi_testo.hpp
python3 -m ziglang c++ -target wasm32-wasi -std=c++17 -O3 -fno-exceptions -mexec-model=reactor -Dthread_local= -Wno-everything -Wl,-z,stack-size=4194304 -Wl,--strip-all -o motore.wasm api.cpp && ls -la motore.wasm

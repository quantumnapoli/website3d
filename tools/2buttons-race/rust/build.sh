#!/bin/sh
# Compila il motore delle particelle e lo copia nel sito: sh build.sh
set -e
cd "$(dirname "$0")"
cargo test --release --quiet
RUSTFLAGS="-C target-feature=+simd128,+bulk-memory" cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/particles.wasm ../../../sites/2buttons-race/media/particles.wasm
ls -l ../../../sites/2buttons-race/media/particles.wasm

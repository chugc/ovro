#!/usr/bin/env bash
set -Eeuo pipefail
trap 'status=$?; printf "Linux IBus package failed at command: %s (exit %s)\\n" "$BASH_COMMAND" "$status" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; echo "::error title=Linux IBus package failed::$BASH_COMMAND (exit $status)"; exit "$status"' ERR

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
VER="$(node -p "require('./package.json').version")"
RUNTIME="native/linux-ibus/runtime-data"
ARTIFACTS="native/linux-ibus/artifacts"

for asset in LekhoniCore.bgk LekhoniPhrases.bgk avro-layout.dat; do
  test -s "$RUNTIME/$asset" || { echo "Missing runtime data: $asset" >&2; exit 1; }
done
mkdir -p "$ARTIFACTS"

package_data() {
  local dest="$1"
  mkdir -p \
    "$dest/usr/lib/ibus" \
    "$dest/usr/share/ibus/component" \
    "$dest/usr/share/ovro-ibus" \
    "$dest/usr/share/doc/ovro-ibus/third-party-licenses" \
    "$dest/usr/share/doc/ovro-ibus/source"

  install -m 755 native/linux-ibus/ibus-engine-ovro "$dest/usr/lib/ibus/ibus-engine-ovro"
  sed "s#<version>[^<]*</version>#<version>${VER}</version>#" native/linux-ibus/ovro.xml \
    > "$dest/usr/share/ibus/component/ovro.xml"
  install -m 644 "$RUNTIME/LekhoniCore.bgk" "$dest/usr/share/ovro-ibus/LekhoniCore.bgk"
  install -m 644 "$RUNTIME/LekhoniPhrases.bgk" "$dest/usr/share/ovro-ibus/LekhoniPhrases.bgk"
  install -m 644 "$RUNTIME/avro-layout.dat" "$dest/usr/share/ovro-ibus/AvroLayout.dat"
  if [ -s "$RUNTIME/LekhoniTrigrams.dat" ]; then
    install -m 644 "$RUNTIME/LekhoniTrigrams.dat" "$dest/usr/share/ovro-ibus/LekhoniTrigrams.dat"
  fi

  local doc_dir="$dest/usr/share/doc/ovro-ibus"
  for source in native/windows-ime/LICENSE native/windows-ime/THIRD_PARTY_NOTICES.md \
    native/windows-ime/data/README.md native/linux-ibus/README.md; do
    if [ ! -f "$source" ]; then
      echo "Missing package documentation source: $source" >&2
      return 1
    fi
    install -m 644 "$source" "$doc_dir/$(basename "$source")"
  done
  cp native/windows-ime/third-party-licenses/*.txt \
    "$dest/usr/share/doc/ovro-ibus/third-party-licenses/"
  cp native/windows-ime/data/source/{imported-core.tsv,imported-keys.tsv,imported-autodict.tsv,imported-autodict-caps.tsv,phrases.tsv} \
    "$dest/usr/share/doc/ovro-ibus/source/"
  cp native/windows-ime/tools/{compile_avro_layout.py,convert_lekho.py} \
    "$dest/usr/share/doc/ovro-ibus/source/"
  mkdir -p "$dest/usr/share/doc/ovro-ibus/source/windows-ime" \
    "$dest/usr/share/doc/ovro-ibus/source/linux-ibus"
  cp -r native/windows-ime/src/core "$dest/usr/share/doc/ovro-ibus/source/windows-ime/"
  cp native/linux-ibus/src/main.cpp native/linux-ibus/Makefile native/linux-ibus/ovro.xml \
    native/linux-ibus/README.md native/linux-ibus/package.sh \
    "$dest/usr/share/doc/ovro-ibus/source/linux-ibus/"
}

# Debian/Ubuntu package: compact runtime data plus corresponding source and licenses.
PKG_DIR="$ARTIFACTS/pkg-deb"
rm -rf "$PKG_DIR"
mkdir -p "$PKG_DIR/DEBIAN"
package_data "$PKG_DIR"
cat > "$PKG_DIR/DEBIAN/control" <<EOF
Package: ovro-ibus
Version: ${VER}
Section: utils
Priority: optional
Architecture: amd64
Depends: ibus, libibus-1.0-5, libglib2.0-0
Maintainer: Ovro <chugc@users.noreply.github.com>
Description: Ovro Phonetic & Direct Bangla system-wide keyboard for Linux (IBus)
EOF
dpkg-deb --build --root-owner-group "$PKG_DIR" "$ARTIFACTS/ovro-ibus-${VER}-linux-amd64.deb"

# Portable archive has /usr at its root so it can be extracted into /.
TAR_DIR="$ARTIFACTS/ovro-ibus-${VER}-linux-x64"
rm -rf "$TAR_DIR"
package_data "$TAR_DIR"
tar -czf "$ARTIFACTS/ovro-ibus-${VER}-linux-x64.tar.gz" -C "$TAR_DIR" usr

echo "Created Linux IBus packages:"
ls -lh "$ARTIFACTS/ovro-ibus-${VER}-linux-amd64.deb" "$ARTIFACTS/ovro-ibus-${VER}-linux-x64.tar.gz"

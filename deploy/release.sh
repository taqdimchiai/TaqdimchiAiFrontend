#!/bin/sh
# Serverda: relizni yoqish, orqaga qaytarish (docs/deploy.md).
#
#   release.sh activate <reliz>   releases/<reliz> ni `current` qiladi
#   release.sh rollback [reliz]   oldingi (yoki koʻrsatilgan) relizga qaytadi
#   release.sh list               relizlar, joriysi * bilan
#
# Tuzilma (skript yonida):
#   releases/<YYYYMMDDTHHMMSSZ>-<sha7>/   har deploy alohida
#   current -> releases/<…>               nginx `root` shu yerga qaraydi
#
# Almashinuv bitta rename (`mv -T`): sahifa hech qachon yarim koʻchirilgan
# papkadan berilmaydi. Joriy relizning assetlari yangisiga qoʻshiladi — ochiq
# turgan eski tab oʻz chunkʼlarini topadi; ASSET_DAYS dan eskilari oʻchadi.
set -eu

ROOT=$(cd "$(dirname "$0")" && pwd)
RELEASES="$ROOT/releases"
KEEP_RELEASES=${KEEP_RELEASES:-5}
ASSET_DAYS=${ASSET_DAYS:-14}

die() {
	echo "release.sh: $*" >&2
	exit 1
}

current_name() {
	if [ -L "$ROOT/current" ]; then basename "$(readlink "$ROOT/current")"; fi
}

# Joriy relizdagi assetlarni (ustidan yozmasdan) <reliz> ga qoʻshadi.
carry_assets() {
	cur=$(current_name)
	[ -n "$cur" ] && [ "$cur" != "$1" ] && [ -d "$RELEASES/$cur/assets" ] || return 0
	mkdir -p "$RELEASES/$1/assets"
	rsync -a --ignore-existing "$RELEASES/$cur/assets/" "$RELEASES/$1/assets/"
	find "$RELEASES/$1/assets" -type f -mtime +"$ASSET_DAYS" -delete
}

switch_to() {
	ln -sfn "releases/$1" "$ROOT/.current.tmp"
	mv -Tf "$ROOT/.current.tmp" "$ROOT/current"
	echo "current -> releases/$1"
}

# Eng yangi KEEP_RELEASES tasi qoladi; joriysi har doim qoladi.
prune() {
	cur=$(current_name)
	ls -1 "$RELEASES" | sort -r | tail -n +$((KEEP_RELEASES + 1)) | while read -r old; do
		[ "$old" = "$cur" ] || rm -rf "${RELEASES:?}/$old"
	done
}

cmd=${1:-}
case "$cmd" in
activate)
	name=${2:-}
	[ -n "$name" ] || die "reliz nomi kerak"
	[ -f "$RELEASES/$name/index.html" ] || die "$RELEASES/$name/index.html yoʻq"
	carry_assets "$name"
	switch_to "$name"
	prune
	;;
rollback)
	cur=$(current_name)
	target=${2:-}
	if [ -z "$target" ]; then
		# Joriysidan oldingi (nomi boʻyicha eskiroq) reliz.
		target=$(ls -1 "$RELEASES" | sort -r | awk -v cur="$cur" 'found { print; exit } $0 == cur { found = 1 }')
	fi
	[ -n "$target" ] || die "qaytadigan reliz yoʻq"
	[ -f "$RELEASES/$target/index.html" ] || die "$RELEASES/$target/index.html yoʻq"
	carry_assets "$target"
	switch_to "$target"
	;;
list)
	cur=$(current_name)
	ls -1 "$RELEASES" | sort -r | while read -r name; do
		if [ "$name" = "$cur" ]; then echo "* $name"; else echo "  $name"; fi
	done
	;;
*)
	die "foydalanish: release.sh activate <reliz> | rollback [reliz] | list"
	;;
esac

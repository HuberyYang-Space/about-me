set -eu
read_site() {
  sha=-
  if [ -f "$2/current/checked" ]; then sha=$(cat "$2/current/checked"); fi
  printf 'ABOUT %s %s\n' "$1" "$sha"
}
read_site html /www/about-me-releases
read_site react /www/about-me-react-releases
read_site vue3 /www/about-me-vue3-releases

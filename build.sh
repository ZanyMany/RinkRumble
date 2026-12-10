#!/usr/bin/env bash
# Joins src/ into index.html
set -e
cd "$(dirname "$0")"
{ cat src/head.html
  echo '<script src="three.min.js"></script><script>'
  echo "if(!window.THREE){document.getElementById('msg').style.display='block';document.getElementById('msg').textContent='The 3D engine did not load. Reload the page.'}else{"
  echo '(()=>{"use strict";'; cat src/{sim,ai,audio,art,play,ui,link,net,main}.js; echo '})()}</script></body></html>'
} > index.html

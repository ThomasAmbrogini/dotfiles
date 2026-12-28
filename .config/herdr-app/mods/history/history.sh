#!/bin/sh
# Show a terminal's history in Neovim, starting at the bottom. q or :q leaves.
hc read "$1" --lines 100000 | sed '${/^\[hc\] incomplete/d;}' | nvim -R \
  -c 'setlocal buftype=nofile noswapfile nomodified' \
  -c 'nnoremap <buffer> <nowait> q <Cmd>qa!<CR>' \
  -c 'normal! G$' -c 'call search("\\S", "bcW")' -c 'normal! 0' -

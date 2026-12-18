const paths = {
  folder: 'M3 18V5q0-1 1-1h5l3 3h7q2 0 2 2v1M2 19l3-8h17l-3 9H3Z',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-6 5 6M9 8a1 1 0 1 0-2 0 1 1 0 0 0 2 0',
  upload:'M12 15V3m-6 6 6-6 6 6M3 14v5q0 2 2 2h14q2 0 2-2v-5',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  keyboard:'M2 5h20v14H2ZM5 9h.1M9 9h.1M13 9h.1M17 9h1M5 12h.1M9 12h.1M13 12h.1M17 12h1M8 15h8',
  github:'M9 22v-3.2c-4.2 1.2-4.2-2-6-2.6M15 22v-4.2c0-1.1-.3-1.7-.8-2.1 3.5-.4 6.8-1.8 6.8-7a5.2 5.2 0 0 0-1.5-3.6C19.7 4 19.6 3 19.3 2c-1.7 0-3.1.9-4 1.4a13 13 0 0 0-6.6 0A8 8 0 0 0 4.7 2c-.4 1-.4 2-.2 3.1A5.2 5.2 0 0 0 3 8.7c0 5.2 3.3 6.6 6.8 7-.5.4-.8 1-.8 2.1v2',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  camera:'M2 7h5l2-3h6l2 3h5v13H2Zm14 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  undo:'M4 10h10a6 6 0 0 1 0 12h-3M9 5l-5 5 5 5',redo:'M20 10H10a6 6 0 0 0 0 12h3M15 5l5 5-5 5',
  reset:'M3 4v6h6m-6 0a9 9 0 1 1 1 7',
  shuffle:'M3 6h2c7 0 7 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 5-3h2m-3-3 3 3-3 3',
  sliders:'M3 6h5m4 0h9M3 18h5m4 0h9M3 12h11m4 0h3M8 4h4v4H8Zm6 6h4v4h-4Zm-6 6h4v4H8Z',
  settings:'M9 3h6l.5 2.5 2 1.2 2.5-.6 2 4-2 1.7v2.1l1.7 1.6-2.5 4-2.4-.8-1.9 1.1-.5 2.2H9l-.6-2.6-2-1.1-2.2.7-2.3-4L4 13.5v-2.4L2 9.6l2.4-4 2.2.9 2-1.1ZM15.4 12.4a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0',
  grid:'M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z',
  compare:'M12 2v20M8 5H3v14h5m8 0h5V5h-5',
  left:'M3 4h18v16H3ZM9 4v16',right:'M3 4h18v16H3Zm12 0v16',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',close:'M5 5l14 14M19 5 5 19',
  fit:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M7 9h10v6H7Z',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',checker:'M3 3h18v18H3Zm6 0v18m6 0V3M3 9h18M3 15h18',
  type:'M4 8V5h16v3m-8-3v14m-4 0h8',dots:'M4 12h.5m7.5 0h.5m7 0h.5',
  save:'M4 4h13l3 3v13H4ZM8 4v6h8V4M8 20v-6h8v6',
  copy:'M9 9h12v12H9ZM5 15H3V3h12v2'
}

export function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}

export function decorate(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    if (el.querySelector('svg')) continue
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
    if (el.title && !el.textContent.trim()) el.setAttribute('aria-label', el.title)
  }
}

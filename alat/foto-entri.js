import { buatViewer } from '../src/viewer.js';
import { rumahGaya } from '../src/gaya-rumah.js';
self.DK_PENUH = true;
self.mulai = (id) => { self.V = buatViewer(document.getElementById('w'), { rumah: rumahGaya(id) }); };

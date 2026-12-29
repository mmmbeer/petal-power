import { build } from './site.js';

build(new URL('../dist/', import.meta.url));

import { App } from './app/App';
import { loadFonts } from './design/fonts';
import { mount } from './mount';

void loadFonts();
mount(<App />);

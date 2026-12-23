// Vzhled rozhraní po částech. Na pořadí záleží: pozdější soubor přepisuje dřívější.
import zaklad from './zaklad.css';
import deska from './deska.css';
import hlaseni from './hlaseni.css';
import nabidky from './nabidky.css';
import kronika from './kronika.css';
import pozice from './pozice.css';
import bitva from './bitva.css';
import zarizeni from './zarizeni.css';
import mobil from './mobil.css';

export default [zaklad, deska, hlaseni, nabidky, kronika, pozice, bitva, zarizeni, mobil].join('\n');

// Podaci: klubovi i rosteri Premijer lige BiH 2026/27 (stanje rostera: jesen 2026, izvor: stranice klubova na en.wikipedia.org).
// Atributi, godine, vrijednosti i plate igraca su generisani u igri i nisu stvarni podaci.
(function (root) {
  const CLUBS = [
    { id: 'zri', name: 'HŠK Zrinjski', short: 'ZRI', city: 'Mostar', stadium: 'Pod Bijelim Brijegom', cap: 9000, c1: '#ffffff', c2: '#c8102e', pat: 'solid', rep: 76, fans: 3500 },
    { id: 'bor', name: 'FK Borac', short: 'BOR', city: 'Banja Luka', stadium: 'Gradski stadion Banja Luka', cap: 10030, c1: '#c8102e', c2: '#1d3f8f', pat: 'stripes', rep: 76, fans: 5000 },
    { id: 'sar', name: 'FK Sarajevo', short: 'SAR', city: 'Sarajevo', stadium: 'Asim Ferhatović Hase (Koševo)', cap: 34500, c1: '#7a1f2b', c2: '#ffffff', pat: 'solid', rep: 73, fans: 7000 },
    { id: 'zel', name: 'FK Željezničar', short: 'ŽEL', city: 'Sarajevo', stadium: 'Grbavica', cap: 13146, c1: '#1b4fa0', c2: '#ffffff', pat: 'solid', rep: 68, fans: 6000 },
    { id: 'vel', name: 'FK Velež', short: 'VEL', city: 'Mostar', stadium: 'Rođeni', cap: 7000, c1: '#c8102e', c2: '#ffffff', pat: 'solid', rep: 67, fans: 3500 },
    { id: 'sir', name: 'NK Široki Brijeg', short: 'ŠIR', city: 'Široki Brijeg', stadium: 'Pecara', cap: 7000, c1: '#1e5bb8', c2: '#ffffff', pat: 'stripes', rep: 67, fans: 1500 },
    { id: 'cel', name: 'NK Čelik', short: 'ČEL', city: 'Zenica', stadium: 'Bilino polje', cap: 13812, c1: '#b01c24', c2: '#111111', pat: 'stripes', rep: 68, fans: 5000 },
    { id: 'rad', name: 'FK Radnik', short: 'RAD', city: 'Bijeljina', stadium: 'Gradski stadion Bijeljina', cap: 6000, c1: '#1c4fa3', c2: '#ffffff', pat: 'solid', rep: 66, fans: 1200 },
    { id: 'bsk', name: 'BSK Banja Luka', short: 'BSK', city: 'Banja Luka', stadium: 'Čaire', cap: 3000, c1: '#1c3f94', c2: '#ffffff', pat: 'solid', rep: 66, fans: 600 },
    { id: 'slo', name: 'FK Sloga Doboj', short: 'SLO', city: 'Doboj', stadium: 'Luke', cap: 3000, c1: '#c8102e', c2: '#ffffff', pat: 'solid', rep: 63, fans: 800 }
  ];
  // Klubovi izvan lige: ucestvuju u Kupu i mogu uci u ligu. Njihovi igraci su generisani.
  const POOL = [
    { id: 'pos', name: 'HŠK Posušje', short: 'POS', city: 'Posušje', stadium: 'Mokri Dolac', cap: 8000, c1: '#1e5bb8', c2: '#ffffff', pat: 'solid', rep: 63, fans: 900 },
    { id: 'rud', name: 'FK Rudar Prijedor', short: 'RUD', city: 'Prijedor', stadium: 'Gradski stadion Prijedor', cap: 3500, c1: '#1f7a3d', c2: '#ffffff', pat: 'solid', rep: 62, fans: 700 },
    { id: 'tuz', name: 'FK Tuzla City', short: 'TUZ', city: 'Tuzla', stadium: 'Tušanj', cap: 7200, c1: '#111111', c2: '#f2b705', pat: 'solid', rep: 60, fans: 800 },
    { id: 'gos', name: 'NK GOŠK Gabela', short: 'GOŠ', city: 'Gabela', stadium: 'Perica-Pero Pavlović', cap: 3000, c1: '#1c4fa3', c2: '#ffffff', pat: 'halves', rep: 60, fans: 500 },
    { id: 'stu', name: 'NK Stupčanica', short: 'STU', city: 'Olovo', stadium: 'Gradski stadion Olovo', cap: 3000, c1: '#1f7a3d', c2: '#ffffff', pat: 'stripes', rep: 60, fans: 500 },
    { id: 'tos', name: 'NK TOŠK Tešanj', short: 'TOŠ', city: 'Tešanj', stadium: 'Luke Tešanj', cap: 7000, c1: '#c8102e', c2: '#111111', pat: 'halves', rep: 59, fans: 700 }
  ];
  // broj,pozicija,drzava,ime
  const ROSTERS = {
    sar: `2,DF,ZIM,Shane Maroodza
3,DF,BIH,Renato Gojković
5,MF,BIH,Rijad Telalović
6,DF,CAN,Jovan Ivanišević
7,FW,CRO,Ivan Šarić
8,MF,CRO,Antonio Galešić
9,FW,CRO,Leo Mikić
11,FW,GHA,Francis Kyeremeh
13,GK,BIH,Sanin Mušija
17,DF,SVN,Filip Kosi
18,DF,BIH,Matija Glogovac
19,FW,COL,Ricardo Caraballo
39,FW,SRB,Andreja Ristić
20,MF,MKD,Agon Elezi
22,DF,BIH,Amar Beganović
23,FW,DEN,Jonathan Agyekum
24,FW,CRO,Filip Živković
25,FW,ESP,Junior Awusi
27,DF,CRO,Luka Hujber
28,GK,BIH,Haris Mujanić
29,MF,BIH,Amar Cerić
30,DF,CRO,Luka Dajčer
31,GK,CRO,Ivan Banić
35,MF,UKR,Serhiy Ihnatkov
38,DF,CIV,Souleymane Méité
40,GK,BIH,Faris Mehić
44,DF,CRO,Petar Mišković
59,MF,BIH,Gojko Cimirot
66,MF,CYP,Rafail Mamas
70,DF,BIH,Selmir Pidro
77,DF,CRO,Mihael Kuprešak
99,FW,CRO,Bartol Barišić
10,FW,SEN,Albert Mendy`,
    zel: `1,GK,BIH,Tarik Abdulahović
4,DF,CRO,Marin Karamarko
5,DF,BIH,Amar Ibrišimović
6,MF,SRB,Aleksa Pejić
7,MF,SEN,Yacouba Dabo
8,MF,BIH,Afan Fočo
9,FW,BIH,Aldian Korora
10,MF,BIH,Madžid Šošić
11,MF,MKD,Matej Cvetanoski
14,MF,POR,Afonso Vitorino
15,DF,BIH,Bojan Nastić
16,MF,BIH,Dženan Šabić
19,FW,CRO,Ante Kuliš
20,DF,CUW,Giovanni Troupée
22,MF,BIH,Admir Gojak
23,MF,BIH,Eldar Dragović
24,DF,BIH,Ajdin Raščić
27,MF,BIH,Deni Milošević
28,MF,LBR,Jonathan Freeman
29,FW,AUT,Muharem Husković
30,DF,GER,Marko Karamarko
32,DF,SVN,Sandro Jovanović
33,DF,NED,Collin Seedorf
34,MF,TUR,Doruk Tuğrul
41,GK,ESP,Ángel Jiménez
49,FW,BRA,Gabriel Cunha
55,MF,BIH,Armin Hodžić
88,MF,BIH,Samir Radovac
90,FW,POR,Rodrigo Piloto
99,GK,BIH,Alvin Ćosić`,
    bor: `1,GK,MKD,Damjan Shishkovski
2,DF,NED,Bart Meijers
3,DF,ESP,Abel Pascual
4,DF,BIH,Branimir Cipetić
6,DF,BIH,Siniša Saničanin
7,FW,BIH,Luka Juričić
9,FW,CRO,Karlo Perić
10,MF,BIH,David Vuković
11,FW,LUX,Alessio Curci
12,MF,BIH,Amer Hiroš
13,MF,NGA,Anderson Esiti
14,FW,BIH,Pavle Đajić
15,MF,BIH,Srđan Grahovac
16,DF,MKD,Sebastián Herrera
17,MF,MNE,Omar Sijarić
18,MF,SRB,Miloš Jojić
19,DF,SRB,Viktor Rogan
20,DF,CRO,Erik Riđan
21,GK,BIH,Nikola Ćetković
22,MF,CRO,Ivan Kukavica
23,MF,BIH,Stojan Vranješ
24,DF,CUW,Jurich Carolina
30,DF,SRB,Nemanja Jakšić
36,FW,SRB,Nikola Terzić
44,MF,CRO,Ante Roguljić
47,MF,BIH,Amar Milak
72,GK,BIH,Mladen Jurkas
77,MF,AUT,Stefan Savić
89,FW,BIH,Matej Deket
93,FW,BIH,Petar Kunić
98,MF,SVN,Sandi Ogrinec
99,FW,ESP,Dani Romera`,
    zri: `1,GK,BIH,Matej Bogdan
4,DF,BIH,Hrvoje Barišić
5,MF,CRO,Dan Lagumdžija
6,MF,BIH,Igor Savić
7,FW,CRO,Niko Gajzler
8,MF,CRO,Ivica Vidović
10,MF,CRO,Mario Čuić
11,FW,AUS,Tomi Jurić
12,DF,CRO,Petar Mamić
15,DF,BIH,Karlo Stapić
17,MF,CRO,Antonio Ilić
18,GK,BIH,Goran Karačić
19,DF,CRO,Marko Vranjković
20,MF,CRO,Antonio Ivančić
21,DF,BIH,Viktor Grbić
24,DF,CRO,Toma Palić
25,FW,CRO,Mario Ćuže
26,FW,SRB,Stefan Cvetković
27,DF,SRB,Slobodan Jakovljević
30,MF,CRO,Neven Đurasek
31,GK,CRO,Zvonimir Šubarić
37,DF,CRO,Darick Kobie Morris
39,FW,BIH,Antonio Arapović
40,DF,BIH,Branko Ćurdo
42,MF,BIH,Marijan Ćavar
44,GK,CRO,Antonio Đaković
77,FW,CRO,Karlo Abramović
80,FW,BIH,Hamza Ljukovac
99,FW,BIH,Nemanja Bilbija`,
    vel: `1,GK,BIH,Faris Ribić
5,DF,COM,Mohamed Abdallah
6,MF,COM,Rafidine Abdullah
7,DF,BIH,Ajdin Nukić
8,MF,BIH,Ante Hrkać
10,MF,BIH,Đani Salčin
11,FW,BIH,Aldin Mešić
13,DF,AUT,Anes Omerovic
14,FW,BIH,Beni Redžić
17,MF,PLE,Ayham Shhade
18,DF,BIH,Said Duranović
19,FW,BIH,Mahir Rahimić
20,MF,BIH,Damir Halilović
22,GK,BIH,Elmin Matardžić
23,DF,BIH,Armin Imamović
24,FW,BIH,Faris Dževahirić
32,FW,BIH,Benjamin Tatar
38,MF,BIH,Dženan Puce
44,MF,BIH,Eldar Mehmedović
45,MF,BIH,Kenan Đuliman
47,FW,BIH,Vedad Abidović
49,MF,SRB,Birsen Leković
55,DF,BIH,Adin Bajrić
66,DF,BIH,Faruk Šetić
77,MF,BIH,Armin Bešagić
80,FW,CRO,Nino Stojanović
83,MF,BIH,Mahir Bešić
91,FW,CRO,Carlo Mateković
92,DF,BIH,Benjamin Zulović
95,GK,SVN,Emil Velić
9,FW,SWE,Moonga Simba`,
    sir: `2,DF,CRO,Mateo Barać
3,DF,BIH,Mateo Soldo
4,MF,BIH,Božo Prusina
5,DF,CRO,Bartul Markovina
6,MF,BIH,Antoni Bajkuša
7,FW,CRO,Dominik Simčić
8,MF,CRO,Mario Kordić-Gružić
9,FW,BRA,Luizinho Guedes
10,FW,BIH,Filip Matić
11,FW,ESP,David Virgili
12,GK,BIH,Ante Slišković
13,DF,CRO,Lukas Magđinski
14,DF,GER,Niko Vukančić
17,MF,CRO,Luka Romac
18,MF,BIH,Marko Matić
19,MF,BIH,Filip Jelčić
23,DF,CRO,Ante Bolanča
26,DF,CRO,Marijan Oršolić
27,MF,BIH,Josip Skoko
29,DF,BIH,Matej Hrkać
30,DF,BIH,Ivan Kraljević
33,DF,BIH,Ivan Jelić
43,GK,CRO,Eugen Ciban
44,FW,CRO,Kristijan Sesar
47,DF,CRO,Ivan Krstanović
51,GK,BIH,Ivan Puljić
77,MF,CRO,Robert Marijanović
80,FW,ESP,Mario Mourelo
90,MF,BIH,Tomislav Tomić`,
    cel: `1,GK,BIH,Arman Šutković
2,DF,BIH,Amer Hodžić
4,DF,BIH,Kenan Horić
5,MF,BIH,Harun Vardo
6,DF,BIH,Amer Mašetić
7,FW,BIH,Dževad Sijamija
8,MF,ESP,Andrés Mohedano
9,FW,SRB,Dejan Vidić
11,FW,ALG,Samy Faraj
13,GK,SRB,Vladimir Savić
14,MF,BIH,Aldin Hrvanović
15,FW,BIH,Marin Popović
17,DF,BIH,Albin Omić
18,MF,MNE,Oliver Šarkić
19,DF,BIH,Nedim Smajlović
20,MF,CRO,Bruno Jenjić
21,DF,BIH,Eldar Sivac
22,DF,BIH,Eman Babić
23,GK,BIH,Adi Durmo
24,DF,BIH,Halid Šabanović
26,FW,LBR,Emmanuel Sieh
27,DF,SRB,Nemanja Tomašević
28,MF,GHA,Joseph Amoah
29,FW,BIH,Vedad Spahić
88,MF,BIH,Faruk Gogić
99,FW,BIH,Anes Mašić`,
    rad: `1,GK,SRB,Dušan Marković
3,DF,SRB,Slaviša Radović
4,DF,ZIM,Tivonge Rushesha
5,DF,CMR,Blondon Meyapya
6,MF,GHA,Felix Osei Agyemang
7,MF,BEL,Indy Boonen
8,MF,CRO,Tino Blaž Lauš
9,FW,SRB,Njegoš Kupusović
10,MF,CRO,Emanuel Črnko
11,FW,BIH,Ognjen Klenpić
14,DF,SRB,Andrija Marković
15,MF,ESP,Pedro Torres Valero
16,DF,BIH,Božidar Dimitrić
17,FW,SRB,Luka Cvetićanin
19,MF,BIH,Huso Karjašević
20,FW,BIH,Vladimir Bradonjić
21,MF,BIH,Marko Bardak
22,DF,BIH,Mustafa Šukilović
25,MF,BIH,Andrej Krstić
26,DF,BIH,Đorđe Ćosić
27,GK,BIH,Vedran Kjosevski
28,DF,AUS,Malik Chamseddine
29,FW,BIH,Danilo Teodorović
70,MF,FRA,Ateef Konaté
77,MF,FRA,Mohamed Ghorzi
85,DF,CRO,Patrik Klančir
99,FW,NGA,Anthony Ijoma
12,GK,CRO,Srđan Nedić
2,DF,BIH,Jovan Pavlović
18,FW,BIH,Andrija Lošić`,
    slo: `1,GK,ESP,Pere García
2,DF,CRO,Marat Žlibanović
3,DF,ESP,Roberto Corral
4,DF,BIH,Niko Božičković
5,DF,MEX,Pablo Jáquez
6,DF,ESP,Raúl Navarro
7,FW,ESP,Jorge Bolívar
8,MF,ESP,Fernán Ferreiroá
9,FW,ESP,Javi Cueto
10,MF,BIH,Mladen Veselinović
11,FW,ESP,Ferni
13,MF,BIH,Darko Savić
14,MF,BIH,Ajdin Redžić
17,DF,BIH,Jasmin Čeliković
19,MF,BIH,Sergej Damjanić
20,FW,NGA,Lanre Kehinde
22,MF,ESP,Chuca
23,MF,ESP,Dani Molina
24,DF,ARG,Benjamín Garay
25,GK,SRB,Bojan Pavlović
26,FW,BIH,Damjan Koprivica
28,DF,SRB,Milan Milanović
29,DF,SRB,Nikola Pejović
33,DF,BIH,Josip Kvesić
44,FW,BIH,Milan Savić
55,MF,BIH,Ognjen Šešlak
92,FW,CRO,Toni Jović
99,MF,SRB,Jovan Đalović
12,GK,SVN,Nikolaj Ostojić`,
    bsk: `2,DF,BIH,Nikola Antešević
5,DF,SEN,Cherif Atab Diouf
7,MF,BIH,Nedim Keranović
8,FW,BIH,Boro Erić
9,MF,BIH,Luka Misimović
10,MF,BIH,David Gavrić
11,MF,BIH,Danko Radić
13,DF,BIH,Danilo Vučenović
14,MF,SRB,Ognjen Radošević
15,DF,BIH,Marko Radić
16,FW,BIH,Faruk Bezdrob
17,DF,BIH,Filip Račić
18,DF,BIH,Aleksandar Subić
19,MF,BIH,Marko Bundalo
20,DF,BIH,Zoran Kvržić
21,DF,BIH,Milijan Kovačević
22,FW,BIH,David Čavić
23,FW,AUT,Miloš Savić
24,MF,BIH,Fedor Predragović
26,DF,BIH,Nebojša Runić
27,MF,BIH,Siniša Ristić
28,MF,AUT,Denis Dizdarević
30,DF,CRO,Domagoj Čulina
31,GK,BIH,Srđan Modić
32,MF,CRO,Juraj Ljubić
33,FW,MKD,Mihail Talevski
49,FW,BIH,Stefan Marčetić
55,MF,BIH,Saša Marjanović
77,GK,BIH,Aleksa Stupar
80,GK,BIH,Mirza Pajić
3,DF,BIH,Jusuf Terzić
90,FW,BIH,Stefan Đurić`
  };
  // Identitet i raspored stadiona. Kapaciteti tribina i natkrivenost Grbavice i Gradskog stadiona Banja Luka su iz javnih izvora,
  // ostalo (koja je tribina natkrivena, okolina, gostujuci dresovi, nadimci) je procjena i mijenja se u editoru.
  const EXTRA = {
    zri: { nick: 'Plemići', founded: 1905, a1: '#c8102e', a2: '#ffffff', st: { W: 3500, E: 4000, N: 750, S: 750, roof: 'E', track: true, hill: 'W' } },
    bor: { nick: 'Crveno-plavi', founded: 1926, a1: '#1d3f8f', a2: '#c8102e', st: { W: 2912, E: 4326, N: 2492, S: 300, roof: 'W', track: true } },
    sar: { nick: 'Bordo tim', founded: 1946, a1: '#ffffff', a2: '#7a1f2b', st: { W: 12000, E: 9500, N: 6500, S: 6500, roof: 'W', track: true, bowl: true, hill: 'E' } },
    zel: { nick: 'Plavi', founded: 1921, a1: '#ffffff', a2: '#1b4fa0', st: { W: 690, E: 4650, N: 5377, S: 2429, roof: 'WE', hill: 'S', blocks: 'N' } },
    vel: { nick: 'Rođeni', founded: 1922, a1: '#ffffff', a2: '#c8102e', st: { W: 3200, E: 2400, N: 1400, S: 0, roof: 'W', hill: 'E' } },
    sir: { nick: 'Plavo-bijeli', founded: 1948, a1: '#ffffff', a2: '#1e5bb8', st: { W: 3000, E: 2500, N: 1500, S: 0, roof: 'W', hill: 'E' } },
    cel: { nick: 'Crveno-crni', founded: 1945, a1: '#111111', a2: '#b01c24', st: { W: 3600, E: 4400, N: 2900, S: 2912, roof: 'W', blocks: 'EN', river: 'W' } },
    rad: { nick: 'Semberci', founded: 1945, a1: '#ffffff', a2: '#1c4fa3', st: { W: 2600, E: 2400, N: 500, S: 500, roof: 'W', track: true } },
    bsk: { nick: '', founded: 0, a1: '#ffffff', a2: '#1c3f94', st: { W: 2000, E: 1000, N: 0, S: 0, roof: 'W' } },
    slo: { nick: 'Crveno-bijeli', founded: 1945, a1: '#ffffff', a2: '#c8102e', st: { W: 1800, E: 1200, N: 0, S: 0, roof: 'W' } }
  };
  CLUBS.forEach(c => Object.assign(c, EXTRA[c.id]));
  const FIRST = ['Amar', 'Haris', 'Kenan', 'Tarik', 'Adnan', 'Emir', 'Nikola', 'Marko', 'Luka', 'Stefan', 'Ivan', 'Josip', 'Mateo', 'Dino', 'Benjamin', 'Armin', 'Jasmin', 'Miloš', 'Aleksandar', 'Filip', 'Petar', 'Ante', 'Edin', 'Nedim', 'Vedad', 'Ajdin', 'Damir', 'Mirza', 'Eldar', 'Dario', 'Nermin', 'Ognjen', 'Tin', 'Anel', 'Semir'];
  const LAST = ['Hodžić', 'Kovačević', 'Begić', 'Marić', 'Jurić', 'Petrović', 'Delić', 'Hadžić', 'Babić', 'Mujić', 'Tomić', 'Pavlović', 'Suljić', 'Bašić', 'Ilić', 'Zukić', 'Perić', 'Lukić', 'Omerović', 'Halilović', 'Vuković', 'Šarić', 'Čolić', 'Krajišnik', 'Mehić', 'Ramić', 'Knežević', 'Barišić', 'Alić', 'Popović', 'Kadrić', 'Bajrić', 'Čović', 'Mandić', 'Salihović', 'Topić'];
  root.DATA = { CLUBS, POOL, ROSTERS, FIRST, LAST };
})(typeof window !== 'undefined' ? window : globalThis);

'use strict';
/* Paid in Full: actors (people, guards and their senses, pathfinding, cars, traffic and pursuit) */

const LOOK = {
  leo: { name: 'Leo', skin: '#e9b98f', hair: '#2a2019', hair2: '#5a4030', buzz: true, young: true, lip: '#c07f72', top: '#36a394', top2: '#2d8c80', legs: '#2c3d5c', hood: true, col: '#3fe0d0' },
  kesar: { name: 'Kesar', skin: '#b57a52', hair: '#9a9a9a', top: '#ece8df', top2: '#d9d4c8', legs: '#4a4d55', vest: '#5b606b', bald: true, col: '#ffb347' },
  imran: { name: 'Imran', skin: '#a8714b', hair: '#141414', top: '#23262e', top2: '#1b1d24', legs: '#16181d', beard: true, col: '#ff5a5a' },
  noor: { name: 'Noor', skin: '#b98058', hair: '#2a1a14', top: '#3d6b4f', top2: '#335a43', legs: '#2d2d38', scarf: '#c9a227', col: '#9be15d' },
  frank: { name: 'Frank', skin: '#b07a54', hair: '#8a8a8a', top: '#6b5a45', top2: '#5a4b3a', legs: '#3b3f4a', beard: true, col: '#d9c7a7' },
  nani: { name: 'Nani', skin: '#a8714b', hair: '#d8d8d8', top: '#7a4b6a', top2: '#6a3d5a', legs: '#4a2e40', scarf: '#d9cbb8', col: '#e8b0d0' },
  police: { name: 'Police', skin: '#a6704a', hair: '#141414', top: '#4f5b3c', top2: '#434e33', legs: '#3a4230', cap: '#2f3a28', col: '#7ad7ff' },
  guard: { name: 'Guard', skin: '#9c6a46', hair: '#111', top: '#1f2430', top2: '#181c26', legs: '#14171d', cap: '#12151b', col: '#ff5a5a' },
  crew: { name: 'Crew', skin: '#a77450', hair: '#111', top: '#f2f0ea', top2: '#d9d6cf', legs: '#1d2a3c', cap: '#1d2a3c', col: '#ff5a5a' },
  man: { name: "Kesar's man", skin: '#a16d47', hair: '#141414', top: '#3a2f2a', top2: '#2e2521', legs: '#1c1c20', beard: true, col: '#ff5a5a' },
  shop: { name: 'Shopkeeper', skin: '#ad7650', hair: '#d8d8d8', top: '#e9e2cf', top2: '#d6cdb6', legs: '#e9e2cf', cap: '#f3f0e6', col: '#ffd36a' },
  doorman: { name: 'Doorman', skin: '#8e5d3d', hair: '#111', top: '#20283a', top2: '#2a3550', legs: '#161b26', cap: '#20283a', col: '#7aa2ff' },
  cafe: { name: 'Café owner', skin: '#c99772', hair: '#5a3a24', top: '#9b3d3d', top2: '#7f3131', legs: '#2c2c34', col: '#ff8a7a' },
  dad: { name: 'Dad', skin: '#b07a54', hair: '#8a8a8a', top: '#6b5a45', top2: '#5a4b3a', legs: '#3b3f4a', beard: true, col: '#d9c7a7' },
  heavy: { name: 'Heavy', skin: '#9a6644', hair: '#141414', top: '#2a2a2e', top2: '#222226', legs: '#18181c', vest: '#4a4434', beard: true, scale: 1.2, col: '#ff5a5a' },
  spotter: { name: 'Spotter', skin: '#a8714b', hair: '#141414', top: '#3d3f30', top2: '#33352a', legs: '#24261e', cap: '#2a2c22', col: '#ff5a5a' },
  runner: { name: 'Runner', skin: '#b07a54', hair: '#141414', top: '#5c2a2a', top2: '#4a2222', legs: '#1d1d22', hood: true, col: '#ff5a5a' },
  shield: { name: 'Shield', skin: '#9c6a46', hair: '#111', top: '#2a3442', top2: '#222b37', legs: '#171c24', cap: '#1a2029', vest: '#38424f', col: '#ff5a5a' },
  torch: { name: 'Night guard', skin: '#a8714b', hair: '#111', top: '#3b4652', top2: '#313b45', legs: '#1d232b', cap: '#2a323b', col: '#ff5a5a' },
  // the men who stand behind the boss: big, quiet, sunglasses indoors
  heavyset: { name: 'Big man', skin: '#9a6644', hair: '#141414', top: '#16161a', top2: '#101013', legs: '#121215', bald: true, shades: true, scale: 1.22, col: '#ff5a5a' },
  hamid: { name: 'Hamid', skin: '#a8714b', hair: '#1a1410', top: '#c9b99a', top2: '#b5a585', legs: '#5a4b3a', beard: true, scarf: '#8a3b2a', col: '#f0a060' },
  // Rayan's character from rayanupadhyay.com: a blocky figure built from Rayan's photo. No name, ever
  boss: { name: "Rayan's character", blocky: true, skin: '#a8735f', hair: '#2a2527', top: '#7e534b', top2: '#977666', legs: '#7b3c30', shoe: '#591816', col: '#ffd36a' },
  // the same figure dressed for the back room in Karama: clothes hung over the skin, no cape (Part 1 only)
  bossDark: { name: 'The man at the table', blocky: true, dressed: true, skin: '#a8735f', hair: '#2a2527', top: '#1d1a19', top2: '#1d1a19', legs: '#7b3c30', shoe: '#591816', col: '#ffd36a' },
  n: { name: 'N', skin: '#b5835c', hair: '#141010', top: '#333', legs: '#222', col: '#c9b8ff' }
};

// Rayan's character's skin (64x64) and cape (10x16), as pixel data: six hex digits a pixel, row by row; ff00ff is see-through
const SKIN64 = [
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff95876880756a716c6e4e4d535d585f3631374d474f68594da96c4eab6a54b06e57a4634d985f4790573b8a51398a584aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff96896b746a606a65684e4d525b555c39343a4a434b65564ba96c4ead6b55b06f58a4644d99604891583c8b51398a584aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff988b6f695e56645e614e4c525852593d383e474048615248a96c4eae6d57b17059a5644e99614892593d8b52398a584aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff998c725d534d5d575a4e4c52564f57403b41433d445d4f46a96c4eaf6e58b1705aa5654e9a6249935a3e8c52398a584aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff988b74534a445550534d4a50544c54403b41403a415a4c45a86c4fae6e58b06f59a5664f9a6249945c3f8c533a8a594bff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff9286704d433e4d474a474449524a523733383f383f594b45a86c4fae6f59ae6f58a5674f9b634a965d418c533b8a594bff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff8d806c463d39443e41413f435148502f2a2f3d373d584a46a86c4fae7059ad6e58a467509b644a975f438c543c8b5a4cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff877b694037333b35383b393d50464e2722263b353a574a46a86c50ad705aac6e57a468509c644b9860458c543d8b5a4cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '857861887b648b7e688c7e6a897c69877a688578678276657b6f613e36352a25272f2b2e43383f322c2f312b2e5043425b4d436455496c5d4f7565557d6e5b8576628d7e6896866f504342312b2e322c2f43383f2f2b2e2a25273e36357b6f61ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '635e5d615c5c5f5a5b5a5456504a4c4640423c36383731344641443c333627212219151530282c2a2525443e3f4a4849434144403e403d3a3d3a36393f3a3d484244504a4c5952544a4849443e3f2a252530282c1915152721223c3336464144ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '4442473d3b40353338302e332e2c312d2b2e2b292c2b292c3533342a2120322a2b817e7f534a4f635d5f42393c4442433c3c3d39393b36353833323633313634323736343937353a44424342393c635d5f534a4f817e7f322a2b2a2120353334ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '161213141011130f101410111813141b16171f191b20191b130b0c3024233d35332b2525382d31372e313e33371e1a1b1d1b1c1c191a1b17181a16171a16161b16171b17181c18191e1a1b3e3337372e31382d312b25253d3533302423130b0cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '40312d4536314a3a364c3c374b3b364b39354a38344836323f2c285d48482c1c1c1309081b0f0f3f31312c1d1d1b11121b13111b12101b110f1a100d1a0f0d1b100e1b100e1b100e1b11122c1d1d3f31311b0f0f1309082c1c1c5d48483f2c28ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '875e52865d51855c50875e528d635793695d986f639c72679a70669368607a4e446a4132683f2f8a5b5174453b69443c65453e664740674942684a45674a4566494464484363474369443c74453b8a5b51683f2f6a41327a4e449368609a7066ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ba826dba826dbb836dbb836dbd846fbe8570bf8672c08774c48a78c29082ab7a6b8c594589523d834f3783513a825847825b4d835b4e835b4e835b4f825a4f81594d80584c7f574b82584783513a834f3789523d8c5945ab7a6bc29082c48a78ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'b27254b27355b37456b47557b37557b37558b37558b27659b17559aa6f57b4755ba7674f9b5b458750388a513e895950875b54865b53865a52855a51855a51865c53885d54895e558959508a513e8750389b5b45a7674fb4755baa6f57b17559ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ff99604b8c48429d4e518533395a13148d23216908045a140cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffa96c4eac6b55b06f58a4634d99604790573c8b51398a584a99604b8c48429d4e5185333983343a95525796605f996357ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffaaa48d533c39c7866ca96d4ba79b7d978a679b755f9e624aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ff995f4a8d4842af5f628a353c621313982b2679130d5b1009ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffa96c4eae6d57b1705aa5644e9a6249935a3d8b52398a584a995f4a8d4842af5f628a353c8f3f459b565d9e68679d6658ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffaaa58e59413dc7856ba86d4ba5987a998c699f7963a0634cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ff9a6049914c46b7686b903a42691313a4332c891e175c0c05ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffa86c4fae6f58af6f59a5664f9b634a955d408c533b8a594b9a6049914c46b7686b903a4297464c9a545ca26c6a9f6658ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffaca6925e4541c5856aa76c4ba396789b8e6ca47e6aa1634cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ff9b61499c5750b3636699424a751514a6332b97272069120cff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffa86c50ad705aac6e57a468509c644b985f448c543c8b5a4c9b61499c5750b3636699424a99484e904a52a26b699e6556ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffafa896634a46c28569a66b4ba294769d906fac8673a06149ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '975b4094593e95593f965a409c6148a45e57a9585b9f484fa04b529e4a519b494f9b494f9f484fa9585ba45e579c6148a76c4ea86d50a96d50a96e51a96d52ae735cab6f57a56a529b654b9b63488d563f8d5d508f64569166579267589369598d5d508d563f9b63489b654ba56a52ab6f57ae735ca96d52b7ae94b6ae97b6af9ab6af9cb4ae9e654c47bf856aa66b4ca76c4ea86d50a96d50a96e51a66b4cbf856a654c47b4ae9eff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '9d59409e5b3f9d5e3f9d613f9c6341a863559c5d4e8e53468e54488f554a90564b91574c8e53469c5d4ea863559c6341b47056b47157b67459b8775cba7c60c89376bc7f68b1705ab5755eab6d4fa16c56996e5e9a7060996e5e996e5f9a6f60996e5ea16c56ab6d4fb5755eb1705abc7f68c89376ba7c60ddd7ccdcd7cedbd6d0d8d3cfd1cdcc6b4e41b98564b47156b47056b47157b67459b8775cb47156b985646b4e41d1cdccff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '84503a8650378752368954348e5837a5604d9a5e48955e4a965f4d965f4e97604e955f4d955e4a9a5e48a5604d8e58379d75619c735f9c725f9c715f9f7260b07963a86d55a1654d9a654b8e614e6e514a554240513e3b503e3a53403c5845415542406e514a8e614e9a654ba1654da86d55b079639f7260b7b192b5af92b4ae92b2ad91ada98ea67f6bb9866fa57c689d75619c735f9c725f9c715fa57c68b9866fa67f6bada98eff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '8c534a8b5045864c3d8247367b422d8d5540955d49935f4b8c59488b59488a59488b5a49935f4b955d498d55407b422d2321252422252523262723263734342c1e206b42357b524059332e2b18202e232b322d35362d383e323f423542433441322d352e232b2b182059332e7b52406b42352c1e20373434b4a486b5a688b6a889b6a98bb7ab8da08772453e40232225232125242225252326272326232225453e40a08772b7ab8dff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '70544579584981594a8a5a4c8d534675402573402b75443477483877483878493978493975443473402b7540258d53466f515d7054606b505c664c58654a58523f472c2c3329282c201d25463d41392b3239262f48363e4e3c4452404855424a39262f392b32463d41201d2529282c2c2c33523f47654a58a69a7f867c646b624e6c65555f5b525150658051527c58606f515d7054606b505c664c587c58608051525150655f5b52ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '592a1a5c32216439286b402f73483775462e75412b74412b7a48337b48337b49347b493474412b75412b75462e7348377f717f7367756054634d41513d324357434d4a3f4a62433e3f303d5942514836413e32395340445840445c41456042453e32394836415942513f303d62433e4a3f4a57434d3d32439d9a8595928489877f6d6a694a464f8c666c8460605e48537f717f7367756054634d41515e48538460608c666c4a464fff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '9739309f443b9a3f37943a328f37306435236c3f2c693a266737216939236b3b256c3c26693a266c3f2c6435238f37308b5a558959558455537f51508458597c545b634c49e29e8d5838317e646582505179504c7c56517e5651825854875c5879504c8250517e6465583831e29e8d634c497c545b845859b19871b39674b49576b49379ac87758c6469c68e818d594e8b5a558959558455537f51508d594ec68e818c6469ac8775ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '93211992201895211b99231da22d288d3e333d1c0a4f2b1b582e1e582f1d572f1d58311e4f2b1b3d1c0a8d3e33a22d28e1ac9fe1ada0e0aea1dfafa3d6a79a9e7e7ba87a7cecb5a1a6716c71545691695da9735fb9806dbe8572bd8471b8806da9735f91695d715456a6716cecb5a1a87a7c9e7e7bd6a79ab2a679b6a97cbaac7fbead83c3af89755550d49c8de5ad9ee1ac9fe1ada0e0aea1dfafa3e5ad9ed49c8d755550c3af89ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'b7362bbb3a30b5342aaf2d24ae2c24a92a2d5e1517320d0639160b39170a39170939180a320d065e1517a92a2dae2c24694b4d7052546d4f516a4c4d715355896157cb8476c78367b6766da2716b3d211d3d1f21452629482a2e482b2f452a2d3d1f213d211da2716bb6766dc78367cb8476896157715355a39275a59374a79473aa9473ad9473bd8d7aa57f7f715151694b4d7052546d4f516a4c4d715151a57f7fbd8d7aad9473ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'c7392ec5372dc53a31c53d35b8362f642827644045301c1d42282c50353962454a694a4f301c1d644045642827b8362f9e614e9b5e4b975a469256428e513d904a3a6a3927ac645864424086514b93594f935740a1644ba2634da4644fa6655293574093594f86514b644240ac64586a3927904a3a8e513d9e9f919b9b8d98988896958397917db08a6aa45f41a1624a9e614e9b5e4b975a46925642a1624aa45f41b08a6a97917dff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ba3a31b93c35b53e38b03f3b9d373422010055090966322b57392d5e41346a4d416b4f4266322b5509092201009d373488523c84503a814e387e4c367f4c389152477f423a7d433a8f534f8b5453905a56814f3f8854408b54418d55428f5543814f3f905a568b54538f534f7d433a7f423a9152477f4c38a5a089a49f88a29e86a29e85a29e83b0987b9f694a91533b88523c84503a814e387e4c3691533b9f694ab0987ba29e83ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  '3904023403023303023202023502026014165d0b0c602d258749488240407c343674282b602d255d0b0c60141635020287503b844e397f4b377b473474402f6a2725853c3f8f4549883f44703034703e3d79493f8452428754428b57448f5b4679493f703e3d703034883f448f4549853c3f6a272574402fb4a98fb3a98db1a88baba283a59b7b9c8b6492674d985e4887503b844e397f4b377b4734985e4892674d9c8b64a59b7bff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff83343a95525796605f9963577c0a17611114631113570b06ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff936b5fa174737357576555539d65539c645799675d977c63ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff8f3f459b565d9e68679d66587c0c17580d10631214580b07ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff926b5ea174747154565d4c499e66549d64579b685d967862ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff97464c9a545ca26c6a9f66587c0e174f090b6212145a0b07ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff936b5da274757658595e4c499f66549d63579b675d967561ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff99484e904a52a26b699e65567a11174f10106214155d0c09ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff946b5da374757b5c5d614e4a9f66549d63579c675d987561ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffa04b529e4a519b494f9b494f9b494f8e4850a069669f63559b604e9b614f9c63509e65529f6355a069668e48509b494f8f6456916657926758936959966b5da575748262635944405a4e505b50535a5054585055594440826263a57574966b5dff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff8e54488f554a90564b91574c92584d9c6153a46a5ca46c5ba26455a46254a46153a36153a46c5ba46a5c9c615392584d9a7060996e5e996e5f9a6f609b7061a57672a77f7c9572676d564b64514757473e4f423a957267a77f7ca576729b7061ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff965f4d965f4e97604e955f4d935e4ca16859a26b5c9c685a985f52985d52975c50965b4e9c685aa26b5ca16859935e4c513e3b503e3a53403c584541614e4a927674af887fcaa094816758725d4d625040574839caa094af887f927674614e4aff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff8c59488b59488a59488b5a498c5b4a976250935f5284534a824e43804b3f7f493d7e493d84534a935f529762508c5b4a362d383e323f42354243344143333e695858a1807abb90825e483d4f3c33483830443830bb9082a1807a69585843333eff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff774838774838784939784939784a3a7a4c3f71413772433b804a41844a42874a42894a4172433b7141377a4c3f784a3a48363e4e3c4452404855424a513b437158642e2e406f5c4ba48d7799836e836c5a715b4a6f5c4b2e2e40715864513b43ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff7a48337b48337b49347b49347b493475443679473c7e4c437a4e43765042745041734f3f7e4c4379473c7544367b49345340445840445c4145604245684848745353382c39ae9082aa847098715f845b49784e3dae9082382c39745353684848ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff6737216939236b3b256c3c266d3d286c3d2d6c3d2e693a2e66352c66352d62312a5c2b24693a2e6c3d2e6c3d2d6d3d287c56517e5651825854875c58865c58a583835c3b35ac7f6ab78775b07f6ea06d5e945f52ac7f6a5c3b35a58383865c58ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff582e1e582f1d572f1d58311e5b35205e3726572d1f44221046190a460f054e0f065c170d442210572d1f5e37265b3520b9806dbe8572bd8471b8806db7816fac827d956d68be9484bc9382b78c7da67b6c976b5ebe9484956d68ac827db7816fff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff39160b39170a39170939180a3a190b3f1a0b3a1c0a6c1e1c9a394093393f923c419641456c1e1c3a1c0a3f1a0b3a190b452629482a2e482b2f452a2d412629987375b18075b98579b08072ab7b6da57567a17163b98579b18075987375412629ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff42282c50353962454a694a4f6c4b50421a11782c2973443e46201d391212330d0e340e0f73443e782c29421a116c4b50a1644ba2634da4644fa66552a66553a5685ca57668ab8774aa8d76a489709c8267967d61ab8774a57668a5685ca66553ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff57392d5e41346a4d416b4f426c50446223236b161758070f3e01033c020338020235010258070f6b16176223236c50448854408b54418d55428f55439258469e675a95695ca68678a6917da3907a9f8e769b8b71a6867895695c9e675a925846ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff',
  'ff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff8749488240407c343674282b6a171c771719680f0f520906540c0b580f0f570e0f530c0d520906680f0f7717196a171c8452428754428b57448f5b46935f4b9a6557926559978169a49d7da29d7c9d9b789998759781699265599a6557935f4bff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ffff00ff'
].join('');
const CAPE16 = 'e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4ceeeea415656e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4415656e2f7f4e2f7f4e2f7f4ceeeeaceeeeae2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4ceeeea506767e2f7f4e2f7f4e2f7f4e2f7f4ceeeeaceeeeaceeeeae2f7f4e2f7f4e2f7f4415656e2f7f4e2f7f4506767415656e2f7f4ceeeeaceeeeae2f7f4e2f7f4e2f7f4506767415656e2f7f4e2f7f4e2f7f4ceeeeabee5e0e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f4e2f7f495c8c9bee5e095c8c995c8c995c8c995c8c995c8c995c8c9bee5e095c8c995c8c9bee5e0ceeeeaceeeeae2f7f4648484506767e2f7f4e2f7f4bee5e0bee5e0bee5e0e2f7f4e2f7f4e2f7f4506767415656e2f7f4e2f7f4ceeeeabee5e0bee5e0e2f7f4e2f7f4e2f7f4e2f7f4ceeeeae2f7f4ceeeeaceeeeabee5e0bee5e0bee5e0ceeeeaceeeea648484506767ceeeeaceeeeaceeeeabee5e0bee5e095c8c9bee5e0bee5e050676741565695c8c9bee5e0ceeeeabee5e095c8c995c8c995c8c9bee5e0bee5e095c8c995c8c995c8c9bee5e0bee5e0';
// a canvas of those pixels (cached), for the 3D model's texture and the portraits
function skinCanvas(hex, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = hex.substr(i * 6, 6); if (v === 'ff00ff') continue; im.data[i * 4] = parseInt(v.slice(0, 2), 16); im.data[i * 4 + 1] = parseInt(v.slice(2, 4), 16); im.data[i * 4 + 2] = parseInt(v.slice(4, 6), 16); im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
const SKINC = { skin: null, cape: null, get s() { return this.skin || (this.skin = skinCanvas(SKIN64, 64, 64)); }, get c() { return this.cape || (this.cape = skinCanvas(CAPE16, 10, 16)); } };
// the face as the site's flat view draws it: the head's front, then the hat layer over it
function drawFace8(g, x, y, s) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(SKINC.s, 8, 8, 8, 8, x, y, 8 * s, 8 * s); g.drawImage(SKINC.s, 40, 8, 8, 8, x, y, 8 * s, 8 * s); g.imageSmoothingEnabled = sm; }
class Person {
  constructor(look, x, y, a = 0) { Object.assign(this, { look: LOOK[look] || look, key: look, x, y, a, vx: 0, vy: 0, r: 11, phase: 0, speed: 0, down: 0, goal: null, hidden: false }); }
}

function drawPerson(c, p) {
  const L = p.look; c.save(); c.translate(p.x, p.y); if (L.scale) c.scale(L.scale, L.scale);
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(3, 4, 13, 10, 0, 0, TAU); c.fill();
  if (p.down) {
    c.rotate(p.da || 0);
    c.fillStyle = L.legs; rr(c, -20, -6, 15, 12, 4); c.fill();
    c.fillStyle = L.top; c.beginPath(); c.ellipse(0, 0, 9, 9, 0, 0, TAU); c.fill();
    c.fillStyle = L.top2 || L.top; c.beginPath(); c.ellipse(2, -12, 6, 3.5, .4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(4, 11, 6, 3.5, -.3, 0, TAU); c.fill();
    c.fillStyle = L.skin; c.beginPath(); c.arc(13, 0, 6, 0, TAU); c.fill();
    c.fillStyle = L.cap || L.hair; c.beginPath(); c.arc(14, 0, 6, -1.6, 1.6); c.fill();
    c.restore(); return;
  }
  c.rotate(p.a);
  const sw = Math.sin(p.phase) * Math.min(1, p.speed / 70);
  c.fillStyle = L.legs; c.beginPath(); c.ellipse(sw * 7, -4.4, 5.2, 3.3, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-sw * 7, 4.4, 5.2, 3.3, 0, 0, TAU); c.fill();
  c.fillStyle = L.top2 || L.top; c.beginPath(); c.ellipse(-sw * 6, -9.6, 4.6, 3.4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sw * 6, 9.6, 4.6, 3.4, 0, 0, TAU); c.fill();
  c.fillStyle = L.skin; c.beginPath(); c.arc(-sw * 6 + 4.5, -10, 2.4, 0, TAU); c.fill(); c.beginPath(); c.arc(sw * 6 + 4.5, 10, 2.4, 0, TAU); c.fill();
  c.fillStyle = L.top; c.beginPath(); c.ellipse(0, 0, 7.6, 11, 0, 0, TAU); c.fill();
  if (L.vest) { c.fillStyle = L.vest; c.beginPath(); c.ellipse(-1.2, 0, 6.2, 9.8, 0, 0, TAU); c.fill(); c.fillStyle = L.top; c.beginPath(); c.moveTo(5, -3); c.lineTo(1, 0); c.lineTo(5, 3); c.fill(); }
  if (L.hood) { c.fillStyle = L.top2; c.beginPath(); c.ellipse(-6.5, 0, 4, 6.8, 0, 0, TAU); c.fill(); }
  if (p.carry) { c.fillStyle = '#b08850'; c.fillRect(6, -6, 9, 12); c.strokeStyle = '#7a5a30'; c.lineWidth = 1; c.strokeRect(6, -6, 9, 12); }
  c.fillStyle = L.skin; c.beginPath(); c.arc(1.5, 0, 6.2, 0, TAU); c.fill();
  if (L.scarf) { c.fillStyle = L.scarf; c.beginPath(); c.arc(.5, 0, 7, 0, TAU); c.fill(); c.fillStyle = L.skin; c.beginPath(); c.ellipse(4.6, 0, 2.6, 4, 0, 0, TAU); c.fill(); }
  else if (L.cap) { c.fillStyle = L.cap; c.beginPath(); c.arc(.6, 0, 6.5, 0, TAU); c.fill(); c.fillRect(4, -4.5, 4.5, 9); }
  else if (L.bald) { c.fillStyle = L.hair; c.beginPath(); c.arc(0, 0, 6.3, Math.PI * .55, Math.PI * 1.45); c.lineTo(0, 0); c.fill(); }
  else { c.fillStyle = L.hair; c.beginPath(); c.arc(0, 0, 6.4, Math.PI * .38, Math.PI * 1.62); c.lineTo(1, 0); c.fill(); }
  if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.arc(4.2, 0, 3.4, -1.25, 1.25); c.fill(); }
  if (L.shades) { c.fillStyle = '#050506'; c.fillRect(5, -4, 2.2, 8); }
  if (p.shield) { c.fillStyle = '#3c4b5e'; rr(c, 10, -12, 4.5, 24, 2); c.fill(); c.fillStyle = 'rgba(190,220,255,.45)'; c.fillRect(11, -8, 2.5, 6); }
  if (p.torchOn) { c.fillStyle = '#fff1cf'; c.beginPath(); c.arc(9, 9, 2, 0, TAU); c.fill(); }
  c.restore();
}

/* ---------- pathfinding (A* on the tile grid) ---------- */
const AS = { g: null, p: null, st: null, stamp: 1, heap: [] };
function walkT(L, x, y) { if (!L.inb(x, y) || SOLID[L.t[y * L.w + x]]) return false; const d = L.dmap.get(y * 4096 + x); return !(d && d.locked && d.open < .6); }
function findPath(L, sx, sy, gx, gy) {
  let a = Math.floor(sx / T), b = Math.floor(sy / T), tx = Math.floor(gx / T), ty = Math.floor(gy / T);
  if (!walkT(L, tx, ty)) { let best = null, bd = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (walkT(L, tx + i, ty + j)) { const d = i * i + j * j; if (d < bd) { bd = d; best = [tx + i, ty + j]; } } if (!best) return null; [tx, ty] = best; }
  if (!walkT(L, a, b)) { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (walkT(L, a + i, b + j)) { a += i; b += j; break; } }
  const W = L.w, N = W * L.h;
  if (!AS.g || AS.g.length !== N) { AS.g = new Float32Array(N); AS.p = new Int32Array(N); AS.st = new Uint32Array(N); AS.cl = new Uint32Array(N); }
  const stamp = ++AS.stamp, g = AS.g, par = AS.p, st = AS.st, cl = AS.cl, s = b * W + a, goal = ty * W + tx;
  const heap = []; const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const pk = (k - 1) >> 1; if (heap[pk][0] <= heap[k][0]) break; [heap[pk], heap[k]] = [heap[k], heap[pk]]; k = pk; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const h = i => { const x = i % W, y = (i / W) | 0, dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + .41 * Math.min(dx, dy); };
  g[s] = 0; st[s] = stamp; par[s] = -1; push(h(s), s); let n = 0, found = false;
  while (heap.length && n++ < 5000) {
    const [, i] = pop(); if (cl[i] === stamp) continue; cl[i] = stamp;
    if (i === goal) { found = true; break; }
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!walkT(L, nx, ny)) continue;
      if (dx && dy && (!walkT(L, x + dx, y) || !walkT(L, x, y + dy))) continue;
      const j = ny * W + nx, ng = g[i] + (dx && dy ? 1.414 : 1);
      if (st[j] !== stamp || ng < g[j]) { st[j] = stamp; g[j] = ng; par[j] = i; push(ng + h(j), j); }
    }
  }
  if (!found) return null;
  const out = []; for (let i = goal; i !== -1 && i !== s; i = par[i]) out.push({ x: (i % W + .5) * T, y: (((i / W) | 0) + .5) * T });
  out.reverse(); out.push({ x: gx, y: gy });
  const sm = []; let cx = sx, cy = sy, k = 0;
  while (k < out.length) { let j = k; while (j + 1 < out.length && walkLine(L, cx, cy, out[j + 1].x, out[j + 1].y)) j++; sm.push(out[j]); cx = out[j].x; cy = out[j].y; k = j + 1; }
  return sm;
}
function walkLine(L, x0, y0, x1, y1) { const d = dist(x0, y0, x1, y1), n = Math.ceil(d / 10); for (let i = 1; i <= n; i++) { const t = i / n; if (circleHits(L, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 10)) return false; } return true; }

/* ---------- guards ---------- */
const GD = { R: 250, FOV: .62, near: 44, walk: 62, run: 168, shootR: 520 };
const FX = [];   // short-lived effects for the renderers: tracers ('tr'), muzzle flashes ('mz'), impacts ('hit')
// first person runs at real-world scale, so people move and stand at human sizes there
const FPK = () => (typeof R3 !== 'undefined' && R3.use() ? .34 : 1);
const PR = () => (typeof R3 !== 'undefined' && R3.use() ? 6 : 11);
function knockDown(g, how) {
  if (g.state === 'down') return;
  g.state = 'down'; g.downT = G.time; g.da = g.a + (Math.random() < .5 ? 1.4 : -1.4); g.sus = 0; g.speed = 0; g.mark = 0; g.how = how;
  const px = g.x + Math.cos(g.da) * 10, py = g.y + Math.sin(g.da) * 10;
  if (g.kind === 'heavy') G.pickups.push({ x: px, y: py, type: 'gun', kind: 'shotgun', n: 8 });
  else if (g.kind === 'spotter') G.pickups.push({ x: px, y: py, type: 'gun', kind: 'carbine', n: 30 });
  else if (g.armed) G.pickups.push({ x: px, y: py, type: 'ammo', n: 6 + (Math.random() * 6 | 0) });
  g.stag = 0; g.tell = 0;
  g.shield = false;
}
// how each kind shoots. Every gun shows a tell first (the gun comes up and its muzzle glints; the spotter's rifle shows its
// red line), no more than two people shoot at Leo at once (fireSlot), and a level can ease its gunfire with L.fireK.
// Before this round: guards 8-14 a hit, bursts of 2-4 every 1.1-2.4 s, 60% at close range; heavies 6 x 4.5; spotters 26.
const rnd = (a, b) => a + Math.random() * (b - a);
const FIRE = { slots: 2, slotT: 2.6, tell: .5, cd0: [1, 1.8], cd: [1.9, 3.2], burst: [2, 3], gap: .24, p: .42, pmin: .06, dmg: [6, 10] };
function fireK() { return (G.level && G.level.fireK) || 1; }
// only a couple of people get to shoot at a time; the rest hold their aim until a slot comes free
function fireSlot(g) {
  if (g.slot > 0) return true;
  let n = 0; for (const o of G.guards) if (o !== g && o.slot > 0 && o.state !== 'down') n++;
  if (n >= FIRE.slots) return false;
  g.slot = FIRE.slotT; return true;
}
function fireTell(g, mx, my, z) { FX.push({ t: 'tell', x: mx, y: my, z, l: .05, L: .05 }); }
function guardFire(g, d, dt) {
  if (g.kind === 'heavy') return heavyFire(g, d, dt);
  if (g.kind === 'spotter') return spotterFire(g, d, dt);
  const fk = fireK();
  g.cd = (g.cd ?? rnd(FIRE.cd0[0], FIRE.cd0[1])) - dt * fk;
  if (g.cd > 0 || d > GD.shootR || G.scene || G.won || G.failed || g.stag > 0) { if (!(g.cd > 0)) g.tell = 0; return; }
  if (Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) > .4) return;
  const fp = FPK() < 1, mx = g.x + Math.cos(g.a) * (fp ? 5 : 14), my = g.y + Math.sin(g.a) * (fp ? 5 : 14);
  if (!g.burst) {
    // the tell: he steadies, the gun comes up and glints, and only then does the burst start
    if (!fireSlot(g)) { g.cd = .4; return; }
    if (!(g.tell > 0)) { g.tell = FIRE.tell; if (d < 380) AU.sfx('cock', clamp(1 - d / 500, .3, .8)); }
    g.tell -= dt; fireTell(g, mx, my, 11.4); if (g.tell > 0) return;
    g.burst = FIRE.burst[0] + (Math.random() * (FIRE.burst[1] - FIRE.burst[0] + 1) | 0);
  }
  g.fired = true; g.burst--; g.cd = g.burst > 0 ? FIRE.gap : rnd(FIRE.cd[0], FIRE.cd[1]); if (g.burst > 0) g.slot = Math.max(g.slot, .5);
  const cover = losClear(G.level, g.x, g.y, P.x, P.y, true) ? 1 : .3;
  const p = clamp(FIRE.p - d / (fp ? 700 : 900), FIRE.pmin, FIRE.p) * (P.sneak ? .7 : 1) * (P.speed > (fp ? 45 : 150) ? .6 : 1) * cover * (g.acc || 1) * fk;
  const hit = Math.random() < p;
  const tx = P.x + (hit ? 0 : (Math.random() - .5) * 34), ty = P.y + (hit ? 0 : (Math.random() - .5) * 34);
  FX.push({ t: 'tr', x0: mx, y0: my, z0: 11.4, x1: tx, y1: ty, z1: hit ? 10 : 4 + Math.random() * 12, l: .08, L: .08, col: '#ffcf8a' });
  FX.push({ t: 'mz', x: mx, y: my, z: 11.4, l: .06, L: .06 });
  AU.sfx('shotE', clamp(1 - d / 900, .25, 1));
  emitNoise(g.x, g.y, 420, false);
  if (hit && P.mode === 'car' && P.car) { P.car.hp -= 1.1; AU.sfx('hit'); shake(2); }
  else if (hit) hurtPlayer(rnd(FIRE.dmg[0], FIRE.dmg[1]), g); else if (Math.random() < .35) AU.sfx('ric');
}
function heavyFire(g, d, dt) {
  const fk = fireK();
  g.cd = (g.cd ?? 1.2) - dt * fk;
  if (g.cd > 0 || d > 250 || G.scene || G.won || G.failed || g.stag > 0) return;
  if (Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) > .5) return;
  const fp = FPK() < 1, mx = g.x + Math.cos(g.a) * (fp ? 5 : 14), my = g.y + Math.sin(g.a) * (fp ? 5 : 14);
  if (!fireSlot(g)) { g.cd = .4; return; }
  if (!(g.tell > 0)) { g.tell = .6; AU.sfx('cock', .9); }
  g.tell -= dt; fireTell(g, mx, my, 11); if (g.tell > 0) return;
  g.cd = 2 + Math.random() * .6; g.tell = 0;
  const cover = losClear(G.level, g.x, g.y, P.x, P.y, true) ? 1 : .3;
  let dmg = 0;
  for (let i = 0; i < 6; i++) {
    const hit = Math.random() < clamp(.8 - d / 220, .03, .7) * cover * (P.sneak ? .8 : 1) * fk;
    if (hit) dmg += 3.5;
    FX.push({ t: 'tr', x0: mx, y0: my, z0: 11, x1: P.x + (Math.random() - .5) * (hit ? 8 : 50), y1: P.y + (Math.random() - .5) * (hit ? 8 : 50), z1: 3 + Math.random() * 10, l: .07, L: .07, col: '#ffbf7a' });
  }
  FX.push({ t: 'mz', x: mx, y: my, z: 11.4, l: .09, L: .09 });
  AU.sfx('shotE', clamp(1.3 - d / 600, .4, 1)); shake(1.5); emitNoise(g.x, g.y, 480, false);
  if (dmg && P.mode === 'car' && P.car) { P.car.hp -= dmg * .2; AU.sfx('hit'); }
  else if (dmg) hurtPlayer(dmg, g);
}
function spotterFire(g, d, dt) {
  const fp = FPK() < 1, mx = g.x + Math.cos(g.a) * (fp ? 5 : 14), my = g.y + Math.sin(g.a) * (fp ? 5 : 14), fk = fireK();
  if (g.tele > 0) {
    g.tele -= dt;
    FX.push({ t: 'tr', x0: mx, y0: my, z0: 11.6, x1: P.x, y1: P.y, z1: fp ? EYE - 1 : 10, l: .03, L: .03, col: '#ff2b2b', laser: true });
    if (g.tele > 0) return;
    g.cd = 2.9 + Math.random() * .8;
    const cover = losClear(G.level, g.x, g.y, P.x, P.y, true) ? 1 : .25, moving = P.speed > (fp ? 45 : 150);
    const hit = Math.random() < .65 * cover * (moving ? .45 : 1) * fk;
    FX.push({ t: 'tr', x0: mx, y0: my, z0: 11.6, x1: P.x + (hit ? 0 : (Math.random() - .5) * 30), y1: P.y + (hit ? 0 : (Math.random() - .5) * 30), z1: 10, l: .12, L: .12, col: '#ffe0e0' });
    FX.push({ t: 'mz', x: mx, y: my, z: 11.6, l: .07, L: .07 });
    AU.sfx('shotE', 1); emitNoise(g.x, g.y, 700, false);
    if (hit && P.mode === 'car' && P.car) { P.car.hp -= 3; AU.sfx('hit'); }
    else if (hit) hurtPlayer(20, g); else AU.sfx('ric');
    return;
  }
  g.cd = (g.cd ?? 1.4) - dt * fk;
  if (g.cd > 0 || d > 760 || G.scene || G.won || G.failed || g.stag > 0) return;
  if (Math.abs(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x))) > .25) return;
  if (!fireSlot(g)) { g.cd = .5; return; }
  g.tele = 1.2; AU.sfx('sus');
  if (!G.flags.toldLaser) { G.flags.toldLaser = true; G.toast('A red line means a rifle is about to fire. Move, or get behind something.', 4.5); }
}
const KINDS = {
  heavy: { hp: 260, look: 'heavy', run: .72, R: 1, tough: true },
  spotter: { hp: 90, look: 'spotter', run: .9, R: 1.4 },
  runner: { hp: 80, look: 'runner', run: 1.15, R: 1 },
  shield: { hp: 150, look: 'shield', run: .8, R: 1 },
  torch: { hp: 100, look: 'torch', run: 1, R: 1.3 }
};
// the nearest open floor to a spot (tile centres, searched outwards): nobody is ever placed inside a container, wall or desk
function freeSpot(x, y) {
  const L = G.level; if (!L || !L.solidT) return { x, y };
  const tx = Math.floor(x / T), ty = Math.floor(y / T); if (!L.solidT(tx, ty)) return { x, y };
  for (let rad = 1; rad < 8; rad++) { let best = null, bd = 1e9;
    for (let oy = -rad; oy <= rad; oy++) for (let ox = -rad; ox <= rad; ox++) { if (Math.max(Math.abs(ox), Math.abs(oy)) !== rad || L.solidT(tx + ox, ty + oy)) continue; const cx = (tx + ox + .5) * T, cy = (ty + oy + .5) * T, d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = { x: cx, y: cy }; } }
    if (best) return best; }
  return { x, y };
}
function makeGuard(def, i, look = 'guard') {
  const r = def.route.map(([x, y]) => freeSpot((x + .5) * T, (y + .5) * T));
  const g = new Person(typeof def.look === 'string' ? def.look : look, r[0].x, r[0].y, 0);
  Object.assign(g, { guard: true, hp: def.hp || 100, armed: def.armed !== false && !def.knife, knife: !!def.knife, route: r, ri: r.length > 1 ? 1 : 0, state: 'patrol', sus: 0, wait: 0, flash: def.light !== false, path: null, pi: 0, repath: 0, last: null, lost: 0, searchT: 0, lookT: 0, susT: 0, inv: null, heard: false, idx: i, lookAround: !!def.look, mark: 0, found: false, sees: false });
  if (r.length > 1) g.a = Math.atan2(r[1].y - r[0].y, r[1].x - r[0].x);
  if (def.a != null) g.a = def.a;
  g.baseA = g.a; g.cover = !def.kind && !def.knife && def.cover !== false && i % 2 === 0;
  const K = KINDS[def.kind];
  if (K) { const lk = typeof def.look === 'string' ? def.look : K.look; g.kind = def.kind; g.look = LOOK[lk]; g.key = lk; g.hp = def.hp || K.hp; if (K.armed === false) { g.armed = false; g.knife = false; } if (K.light === false) g.flash = false; if (def.kind === 'shield') g.shield = true; if (def.kind === 'torch') { g.torchOn = true; g.lookAround = true; } }
  return g;
}
function guardMove(g, tx, ty, spd, dt) {
  const L = G.level; spd *= FPK();
  if (dist(g.x, g.y, tx, ty) < 14) { g.speed = 0; return true; }
  g.repath -= dt;
  if (!g.path || g.repath <= 0 || dist(g.ptx, g.pty, tx, ty) > 48) { g.path = findPath(L, g.x, g.y, tx, ty); g.pi = 0; g.ptx = tx; g.pty = ty; g.repath = g.state === 'alert' ? .45 : 2.5; }
  let wx = tx, wy = ty;
  if (g.path) { while (g.pi < g.path.length - 1 && dist(g.x, g.y, g.path[g.pi].x, g.path[g.pi].y) < 14) g.pi++; if (g.pi < g.path.length) { wx = g.path[g.pi].x; wy = g.path[g.pi].y; } }
  const a = Math.atan2(wy - g.y, wx - g.x);
  g.a += clamp(angDiff(g.a, a), -7 * dt, 7 * dt);
  const ox = g.x, oy = g.y;
  moveCircle(L, g, Math.cos(a) * spd * dt, Math.sin(a) * spd * dt, g.r);
  const moved = dist(ox, oy, g.x, g.y);
  g.stuck = moved < spd * dt * .2 ? (g.stuck || 0) + dt : 0;
  if (g.stuck > .8) { g.path = null; g.stuck = 0; moveCircle(L, g, (Math.random() - .5) * 20, (Math.random() - .5) * 20, g.r); }
  g.speed = spd; g.phase += spd * dt * .09;
  for (const d of L.doors) if (!d.locked && d.open < 1 && dist(g.x, g.y, d.x, d.y) < 46) { if (d.open < .05) AU.sfx('door'); d.want = 1; }
  return false;
}
function guardAlert(g, why) {
  if (g.state === 'down') return;
  if (g.state !== 'alert') { g.state = 'alert'; g.mark = 1.5; AU.sfx('alert'); haptic(60); G.spotted = (G.spotted || 0) + 1; }
  g.sus = 1.2; g.lost = 0;
  if (why !== 'relay') for (const o of G.guards) if (o !== g && o.state !== 'down' && o.state !== 'alert' && dist(o.x, o.y, g.x, g.y) < 420) { o.last = g.last; guardAlert(o, 'relay'); }
}
function emitNoise(x, y, r, fromPlayer = true) {
  for (const g of G.guards) {
    if (g.state === 'down' || dist(g.x, g.y, x, y) > r) continue;
    if (g.state === 'alert') { if (fromPlayer) { g.last = { x, y }; g.lost = 0; } continue; }
    if (g.state !== 'suspect') AU.sfx('sus');
    g.state = 'suspect'; g.inv = { x, y }; g.heard = true; g.susT = 0; g.lookT = 0; g.sus = Math.max(g.sus, .4); g.mark = 1;
  }
}
function guardStep(g, dt) {
  if (g.state === 'down') return;
  if (g.passive) { g.speed = 0; g.sees = false; g.mark = 0; return; }
  if (g.delay > 0) { g.delay -= dt; g.speed = 0; return; }
  g.slot = Math.max(0, (g.slot || 0) - dt);
  // a pistol whip or a falling crate leaves him reeling for a moment
  if (g.stag > 0) { g.stag -= dt; g.speed = 0; g.aim = false; g.tell = 0; g.burst = 0; return; }
  g.r = PR();
  const L = G.level; g.mark = Math.max(0, g.mark - dt);
  let sees = false; const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy);
  const KD = KINDS[g.kind];
  const R = GD.R * (g.state === 'alert' ? 1.35 : g.state === 'search' ? 1.15 : 1) * (L.alarm ? 1.12 : 1) * (KD ? KD.R : 1);
  if (!G.scene && P.mode === 'foot' && !G.won) {
    if (d < R) {
      const inFov = Math.abs(angDiff(g.a, Math.atan2(dy, dx))) < GD.FOV * (g.state === 'alert' ? 1.4 : 1) || d < GD.near * (P.sneak ? .55 : 1);
      if (inFov && losClear(L, g.x, g.y, P.x, P.y, P.sneak && d > 64)) sees = true;
    }
    if (sees) {
      const rate = (g.state === 'alert' ? 4 : 1.3) * P.vis * (1.2 - d / R * .8) * (P.sneak ? .55 : 1) * (P.speed > 170 ? 1.6 : 1) * (L.alarm ? 1.5 : 1);
      g.sus = Math.min(1.2, g.sus + rate * dt); g.last = { x: P.x, y: P.y };
    } else g.sus = Math.max(0, g.sus - (g.state === 'alert' ? .1 : .2) * dt);
  } else if (!G.scene && !G.won && P.mode === 'car' && g.state === 'alert' && g.armed) {
    // officers and gunmen on foot shoot at the car too
    if (d < 460 && losClear(L, g.x, g.y, P.x, P.y, false)) { sees = true; g.last = { x: P.x, y: P.y }; }
  }
  g.sees = sees; g.aim = false;
  if (!sees && g.state !== 'alert' && !G.scene) for (const o of G.guards) {
    if (o === g || o.state !== 'down' || o.found) continue;
    const od = dist(g.x, g.y, o.x, o.y);
    if (od < R * .85 && Math.abs(angDiff(g.a, Math.atan2(o.y - g.y, o.x - g.x))) < GD.FOV && losClear(L, g.x, g.y, o.x, o.y, false)) { o.found = true; L.alarm = true; g.state = 'suspect'; g.inv = { x: o.x, y: o.y }; g.heard = true; g.susT = 0; g.lookT = 0; g.mark = 1.2; AU.sfx('sus'); G.toast('They found someone you knocked out. Everyone is looking harder now.'); }
  }
  if (g.state !== 'alert' && g.sus >= 1) guardAlert(g);
  else if ((g.state === 'patrol' || g.state === 'return' || g.state === 'search') && g.sus > .3 && sees) { g.state = 'suspect'; g.inv = g.last; g.susT = 0; g.lookT = 0; g.heard = false; g.mark = 1; AU.sfx('sus'); }
  switch (g.state) {
    case 'patrol': {
      if (g.route.length < 2) { g.lookT += dt; g.speed = 0; g.a = g.baseA + Math.sin(g.lookT * .7) * 1.1; break; }
      if (g.wait > 0) { g.wait -= dt; g.speed = 0; g.a += Math.sin(G.time * 1.3 + g.idx) * dt * 1.2; break; }
      const tg = g.route[g.ri];
      if (guardMove(g, tg.x, tg.y, GD.walk, dt)) { g.ri = (g.ri + 1) % g.route.length; g.wait = g.lookAround ? 2.6 : 1 + (g.idx % 3) * .4; }
      break;
    }
    case 'suspect': {
      g.susT += dt;
      const tgt = g.inv || g.last;
      if (!tgt) { g.state = 'return'; break; }
      if (g.sus > .55 || g.heard) {
        if (guardMove(g, tgt.x, tgt.y, GD.walk * 1.25, dt)) { g.lookT += dt; g.a += dt * 2.2; }
      } else { g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(tgt.y - g.y, tgt.x - g.x)), -4 * dt, 4 * dt); if (g.susT > 2.6) g.lookT += dt; }
      if (g.lookT > 2.8 || g.susT > 14) { g.state = 'return'; g.heard = false; g.inv = null; g.path = null; }
      break;
    }
    case 'alert': {
      if (KD && kindAlert(g, KD, sees, d, dx, dy, dt)) break;
      const tgt = sees ? P : g.last;
      if (!tgt) { g.state = 'search'; g.searchT = 8; break; }
      const fp = FPK() < 1;
      if (sees && d < (fp ? 19 : 28) && !G.scene && !G.won && P.mode === 'foot') {
        g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(dy, dx)), -8 * dt, 8 * dt);
        g.melee = (g.melee ?? .35) - dt; if (g.melee <= 0) { g.melee = g.knife ? .85 : 1; hurtPlayer(g.knife ? 16 : 10, g); AU.sfx(g.knife ? 'slash' : 'hit'); }
        break;
      }
      if (g.cover && g.armed && coverStep(g, sees, d, dt)) { g.aim = sees && g.armed && g.cvPh === 'peek'; if (g.aim) guardFire(g, d, dt); break; }
      if (sees && g.armed && d < (fp ? 230 : 280)) { g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(dy, dx)), -6 * dt, 6 * dt); g.lost = 0; }
      else {
        const arrived = guardMove(g, tgt.x, tgt.y, GD.run * (L.chaseK || 1) * (g.knife ? 1.25 : 1), dt);
        if (!sees) { g.lost += dt; if (arrived || g.lost > 5) { g.state = 'search'; g.searchT = 9; g.path = null; g.sp = null; } }
        else g.lost = 0;
      }
      g.aim = sees && g.armed;
      if (g.aim) guardFire(g, d, dt);
      break;
    }
    case 'search': {
      g.searchT -= dt;
      if (!g.sp || g.spT <= 0) { const base = g.last || g; for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, r = 60 + Math.random() * 180, x = base.x + Math.cos(a) * r, y = base.y + Math.sin(a) * r; if (!L.solidAt(x, y)) { g.sp = { x, y }; break; } } g.spT = 4; }
      g.spT -= dt;
      if (g.sp && guardMove(g, g.sp.x, g.sp.y, GD.walk * 1.4, dt)) { g.a += dt * 2.5; }
      if (g.searchT <= 0) { g.state = 'return'; g.sus = 0; g.path = null; }
      break;
    }
    case 'return': {
      const tg = g.route[g.ri] || g.route[0];
      if (guardMove(g, tg.x, tg.y, GD.walk, dt)) { g.state = 'patrol'; g.wait = 1; }
      break;
    }
  }
  // the night guard's torch sweeps from side to side as he walks the rows
  if (g.kind === 'torch' && g.state !== 'alert') g.a += Math.sin(G.time * 1.5 + g.idx * 2) * 1.6 * dt;
}
// cover: he runs to somewhere you can't see him, waits, leans out for one burst, then moves to the next spot
function coverStep(g, sees, d, dt) {
  const L = G.level, fp = FPK() < 1;
  if (d < (fp ? 40 : 60)) return false;
  g.cvT = (g.cvT || 0) - dt;
  if (!g.cvPh || (g.cvPh === 'go' && !g.cv)) { g.cvPh = 'go'; g.cv = findCover(g); g.cvT = 4; }
  if (g.cvPh === 'go') {
    if (!g.cv) { g.cvPh = 'peek'; g.cvT = 3; return false; }
    const at = guardMove(g, g.cv.x, g.cv.y, GD.run * (L.chaseK || 1), dt);
    if (at || g.cvT <= 0) { g.cvPh = 'hide'; g.cvT = 1.4 + Math.random() * 1.4; g.speed = 0; }
    return true;
  }
  if (g.cvPh === 'hide') {
    g.speed = 0; if (g.last) g.a += clamp(angDiff(g.a, Math.atan2(g.last.y - g.y, g.last.x - g.x)), -5 * dt, 5 * dt);
    if (g.cvT <= 0) { g.cvPh = 'peek'; g.cvT = 2.8; g.peekN = g.burstN || 0; }
    return true;
  }
  // peek: step towards where he last saw you until he can see you, fire once, then find new cover
  if (!sees) { const tg = g.last || P; guardMove(g, tg.x, tg.y, GD.walk * 1.3, dt); }
  else { g.speed = 0; g.a += clamp(angDiff(g.a, Math.atan2(P.y - g.y, P.x - g.x)), -6 * dt, 6 * dt); }
  if (g.cvT <= 0 || (g.fired && !g.burst)) { g.fired = false; g.cvPh = 'go'; g.cv = findCover(g); g.cvT = 4; }
  return true;
}
function findCover(g) {
  const L = G.level; let best = null, bd = 1e9;
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * TAU, r = 30 + Math.random() * 130, x = g.x + Math.cos(a) * r, y = g.y + Math.sin(a) * r;
    if (circleHits(L, x, y, 12) || dist(x, y, P.x, P.y) < 120) continue;
    if (losClear(L, P.x, P.y, x, y, false)) continue;
    const dd = dist(x, y, g.x, g.y) + dist(x, y, P.x, P.y) * .25; if (dd < bd) { bd = dd; best = { x, y }; }
  }
  return best;
}
// alert behaviour for the special kinds; returns false to fall back to the ordinary guard's
function kindAlert(g, KD, sees, d, dx, dy, dt) {
  const L = G.level, fp = FPK() < 1, foot = !G.scene && !G.won && P.mode === 'foot', face = k => { g.a += clamp(angDiff(g.a, Math.atan2(dy, dx)), -k * dt, k * dt); };
  if (g.kind === 'heavy') {
    // the heavy walks straight at you, firing, and shoves you off your feet up close
    const tgt = sees ? P : g.last;
    if (!tgt) { g.state = 'search'; g.searchT = 8; return true; }
    if (sees && foot && d < (fp ? 20 : 30)) {
      g.speed = 0; face(8); g.melee = (g.melee || 0) - dt;
      if (g.melee <= 0) { g.melee = 1.3; hurtPlayer(12, g); AU.sfx('hit'); shake(5); const k = 34 / (d || 1); moveCircle(L, P, dx * k, dy * k, P.r || 11); }
      return true;
    }
    const arrived = guardMove(g, tgt.x, tgt.y, (sees && d < 260 ? GD.walk * .9 : GD.run * KD.run), dt);
    if (sees) { face(9); g.lost = 0; } else { g.lost += dt; if (arrived || g.lost > 6) { g.state = 'search'; g.searchT = 9; g.path = null; } }
    g.aim = sees; if (sees) guardFire(g, d, dt);
    return true;
  }
  if (g.kind === 'spotter') {
    // the spotter keeps its distance and its rifle on you
    const tgt = sees ? P : g.last;
    if (!tgt) { g.state = 'search'; g.searchT = 8; return true; }
    if (sees && d < 760) { g.speed = 0; if (!(g.tele > 0)) face(4); g.lost = 0; g.aim = true; guardFire(g, d, dt); return true; }
    g.tele = 0;
    const arrived = guardMove(g, tgt.x, tgt.y, GD.run * KD.run, dt);
    if (!sees) { g.lost += dt; if (arrived || g.lost > 6) { g.state = 'search'; g.searchT = 9; g.path = null; } }
    return true;
  }
  if (g.kind === 'shield') {
    // the shield walks straight at you behind it; bullets from the front just spark off. Whip it out of his hands, or get round him
    const tgt = sees ? P : g.last;
    if (!tgt) { g.state = 'search'; g.searchT = 8; return true; }
    if (sees && foot && d < (fp ? 20 : 30)) {
      g.speed = 0; face(8); g.melee = (g.melee ?? .5) - dt;
      if (g.melee <= 0) { g.melee = 1.4; hurtPlayer(9, g); AU.sfx('hit'); shake(4); const k = 26 / (d || 1); moveCircle(L, P, dx * k, dy * k, P.r || 11); }
      return true;
    }
    const arrived = guardMove(g, tgt.x, tgt.y, GD.walk * (g.shield ? .85 : 1.6), dt);
    if (sees) { face(6); g.lost = 0; } else { g.lost += dt; if (arrived || g.lost > 6) { g.state = 'search'; g.searchT = 9; g.path = null; } }
    g.acc = .7; g.aim = sees; if (sees) guardFire(g, d, dt);
    return true;
  }
  if (g.kind === 'runner') {
    // the runner closes the distance fast, round the side of you, and goes for you up close
    if (!sees || !foot) return false;
    if (d < (fp ? 19 : 28)) return false;
    g.flT = (g.flT || 0) - dt;
    if (!g.fl || g.flT <= 0 || dist(g.x, g.y, g.fl.x, g.fl.y) < 20) {
      const base = Math.atan2(g.y - P.y, g.x - P.x), side = g.idx % 2 ? 1 : -1, close = d < 200;
      for (let i = 0; i < 6; i++) { const a = base + side * (close ? .5 + i * .15 : .7 + i * .2), r = close ? 10 : 70 + Math.random() * 40, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!L.solidAt(x, y)) { g.fl = { x, y }; break; } }
      g.flT = close ? .8 : 1.6;
    }
    if (g.fl) guardMove(g, g.fl.x, g.fl.y, GD.run * KD.run * (L.chaseK || 1), dt);
    g.a = Math.atan2(dy, dx); g.lost = 0; g.aim = d > 120; if (g.aim) guardFire(g, d, dt);
    return true;
  }
  return false;
}
function guardLight(g) {
  if (g.state === 'down' || !g.flash) return;
  const col = g.state === 'alert' ? '#ff7a6a' : g.state === 'suspect' || g.state === 'search' ? '#ffd27a' : '#fff1cf';
  const tk = g.kind === 'torch' ? 1.3 : 1;
  addLight(g.x + Math.cos(g.a) * 8, g.y + Math.sin(g.a) * 8, GD.R * tk * (g.state === 'alert' ? 1.2 : 1), col, g.kind === 'torch' ? .85 : .6, g.a, GD.FOV * (g.kind === 'torch' ? .7 : 1));
}
function guardOverlay(c, g) {
  if (g.state === 'down') return;
  const [sx, sy] = [g.x, g.y - 26];
  if (g.state === 'alert') { c.fillStyle = '#ff4d4d'; c.font = '900 20px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('!', sx, sy); return; }
  if (g.sus > .02 || g.state === 'suspect' || g.state === 'search') {
    const v = Math.min(1, g.sus);
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(sx, sy, 9, 0, TAU); c.stroke();
    c.strokeStyle = v > .6 ? '#ff7a4d' : '#ffd23f'; c.beginPath(); c.arc(sx, sy, 9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(v, g.state === 'search' ? 1 : .05)); c.stroke();
    c.fillStyle = '#ffd23f'; c.font = '800 12px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', sx, sy + 1); c.textBaseline = 'alphabetic';
  }
}

/* ---------- cars ---------- */
const CARK = {
  sedan: { L: 44, W: 21, cols: ['#c9ccd2', '#1d1f24', '#8c1d24', '#2c4f7c', '#e8e4da', '#4a4f57', '#6b6f79'], maxV: 330, acc: 330 },
  taxi: { L: 44, W: 21, cols: ['#ece5d2'], maxV: 320, acc: 320 },
  suv: { L: 50, W: 24, cols: ['#f2f2f2', '#121316', '#3a3d44'], maxV: 360, acc: 360 },
  van: { L: 52, W: 24, cols: ['#dad7cf'], maxV: 300, acc: 290 },
  pickup: { L: 50, W: 23, cols: ['#8a3b2a', '#5b6b4a', '#c9c2b2'], maxV: 340, acc: 340 },
  police: { L: 48, W: 22, cols: ['#f4f4f4'], maxV: 380, acc: 380 }
};
let CID = 0;
class Car {
  constructor(kind, x, y, a, o = {}) {
    const s = CARK[kind];
    Object.assign(this, { kind, x, y, a, vx: 0, vy: 0, hp: 100, spec: s, L: s.L, W: s.W, col: s.cols[Math.floor(Math.random() * s.cols.length)], ai: null, id: ++CID, maxV: s.maxV, acc: s.acc, brk: 520, grip: 7.5, steer: 2.6, sandK: .7, parked: false, brakeT: 0, siren: false, stuck: 0, rev: 0, repath: 0 }, o);
  }
  get sp() { return Math.hypot(this.vx, this.vy); }
  fwd() { return this.vx * Math.cos(this.a) + this.vy * Math.sin(this.a); }
}
function carHits(c) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a), h = c.L / 2 - c.W / 2, r = c.W / 2 - 1;
  for (const s of [-1, 0, 1]) if (circleHits(G.level, c.x + fx * h * s, c.y + fy * h * s, r)) return true;
  return false;
}
function carDrive(c, thr, steer, hb, dt) {
  const L = G.level, fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
  let fv = c.vx * fx + c.vy * fy, lv = c.vx * rx + c.vy * ry;
  const sand = L.tileAt(c.x, c.y) === TL.SAND, top = c.maxV * (sand ? c.sandK : 1);
  if (thr > 0) fv += c.acc * thr * dt * (fv < 0 ? 2.2 : 1);
  else if (thr < 0) { if (fv > 15) fv -= c.brk * -thr * dt; else fv += c.acc * .55 * thr * dt; }
  if (hb) fv -= Math.sign(fv) * Math.min(Math.abs(fv), 240 * dt);
  fv -= fv * (sand ? 1.1 : .3) * dt;
  if (fv > top) fv = lerp(fv, top, Math.min(1, 3 * dt));
  if (fv < -top * .4) fv = -top * .4;
  lv *= Math.exp(-(hb ? 1.8 : c.grip * (sand ? .55 : 1)) * dt);
  c.brakeT = thr < 0 && fv > 10 ? .2 : Math.max(0, c.brakeT - dt);
  const sf = clamp(Math.abs(fv) / 110, 0, 1) * (1 - clamp((Math.abs(fv) - 280) / 600, 0, .4));
  const pa = c.a;
  c.a += steer * c.steer * sf * dt * (fv < 0 ? -1 : 1) * (hb ? 1.35 : 1);
  if (carHits(c)) c.a = pa;
  const nfx = Math.cos(c.a), nfy = Math.sin(c.a);
  c.vx = nfx * fv - nfy * lv; c.vy = nfy * fv + nfx * lv;
  carMove(c, dt);
  if ((Math.abs(lv) > 70 || (hb && Math.abs(fv) > 90)) && c.sp > 60) {
    for (const s of [-1, 1]) { const bx = c.x - nfx * c.L * .35 - nfy * s * c.W * .38, by = c.y - nfy * c.L * .35 + nfx * s * c.W * .38; if (c._sk) skid(c._sk[s > 0 ? 1 : 0][0], c._sk[s > 0 ? 1 : 0][1], bx, by, sand ? .12 : .35); }
    c._sk = [[c.x - nfx * c.L * .35 + nfy * c.W * .38, c.y - nfy * c.L * .35 - nfx * c.W * .38], [c.x - nfx * c.L * .35 - nfy * c.W * .38, c.y - nfy * c.L * .35 + nfx * c.W * .38]];
    if (sand || Math.random() < .3) puff(c.x - nfx * c.L * .45, c.y - nfy * c.L * .45, { vx: -nfx * 30 + (Math.random() - .5) * 40, vy: -nfy * 30 + (Math.random() - .5) * 40, s: 6, s2: 22, c: sand ? '#c9a878' : '#9a9aa2', a: sand ? .4 : .22, L: 1.1 });
  } else c._sk = null;
  if (sand && c.sp > 80 && Math.random() < .5) puff(c.x - nfx * c.L * .5, c.y - nfy * c.L * .5, { vx: -nfx * 20, vy: -nfy * 20, s: 5, s2: 20, c: '#c9a878', a: .3, L: 1.2 });
}
function carMove(c, dt) {
  const n = Math.ceil(c.sp * dt / 8) || 1; let imp = 0;
  for (let i = 0; i < n; i++) {
    const dx = c.vx * dt / n, dy = c.vy * dt / n;
    c.x += dx; if (carHits(c)) { c.x -= dx; imp = Math.max(imp, Math.abs(c.vx)); c.vx *= -.3; c.vy *= .85; }
    c.y += dy; if (carHits(c)) { c.y -= dy; imp = Math.max(imp, Math.abs(c.vy)); c.vy *= -.3; c.vx *= .85; }
  }
  if (imp > 90) carImpact(c, imp);
}
function carImpact(c, imp, x, y) {
  const k = c === P.car ? 1 : .5; c.hp -= (imp - 80) * .1 * k * (c.armor || 1);
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  const px = x ?? c.x + fx * c.L / 2, py = y ?? c.y + fy * c.L / 2;
  for (let i = 0; i < 8; i++) puff(px, py, { vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260, s: 3, s2: 1, c: '#ffcf6a', a: 1, add: true, L: .35, dr: 4 });
  if (c === P.car || dist(c.x, c.y, CAM.x, CAM.y) < 500) AU.sfx('crash', Math.min(1, imp / 320));
  if (c === P.car) { shake(Math.min(14, imp / 28)); haptic(35); }
}
function collideCars(list) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (Math.abs(a.x - b.x) > 70 || Math.abs(a.y - b.y) > 70) continue;
    let best = null;
    const pa = [-1, 1].map(s => [a.x + Math.cos(a.a) * s * (a.L / 2 - a.W / 2), a.y + Math.sin(a.a) * s * (a.L / 2 - a.W / 2)]);
    const pb = [-1, 1].map(s => [b.x + Math.cos(b.a) * s * (b.L / 2 - b.W / 2), b.y + Math.sin(b.a) * s * (b.L / 2 - b.W / 2)]);
    for (const p of pa) for (const q of pb) { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), m = a.W / 2 + b.W / 2; if (d < m && (!best || m - d > best.o)) best = { o: m - d, nx: d ? dx / d : 1, ny: d ? dy / d : 0, x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 }; }
    if (!best) continue;
    const ia = a.parked ? 0 : 1, ib = b.parked ? 0 : 1, s = ia + ib; if (!s) continue;
    const ax = a.x, ay = a.y, bx = b.x, by = b.y;
    a.x -= best.nx * best.o * ia / s; a.y -= best.ny * best.o * ia / s; b.x += best.nx * best.o * ib / s; b.y += best.ny * best.o * ib / s;
    if (ia && carHits(a)) { a.x = ax; a.y = ay; } if (ib && carHits(b)) { b.x = bx; b.y = by; }
    const vn = (b.vx - a.vx) * best.nx + (b.vy - a.vy) * best.ny;
    if (vn < 0) {
      const jj = -1.3 * vn / s; a.vx -= best.nx * jj * ia; a.vy -= best.ny * jj * ia; b.vx += best.nx * jj * ib; b.vy += best.ny * jj * ib;
      if (-vn > 70) { carImpact(a, -vn * (b.ram ? 1.6 : 1), best.x, best.y); carImpact(b, -vn, best.x, best.y); if (a.onHit) a.onHit(b, -vn); if (b.onHit) b.onHit(a, -vn); }
    }
  }
}
function drawCar(c, car) {
  const Lh = car.L / 2, Wh = car.W / 2, col = car.col;
  c.save(); c.translate(car.x, car.y); c.rotate(car.a);
  c.fillStyle = 'rgba(0,0,0,.38)'; rr(c, -Lh + 3, -Wh + 4, car.L, car.W, 7); c.fill();
  c.fillStyle = col; rr(c, -Lh, -Wh, car.L, car.W, 6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, -Lh + 2, -Wh + 1, car.L - 4, 3, 2); c.fill();
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -Lh + 2, Wh - 4, car.L - 4, 3, 2); c.fill();
  const glass = '#17202d', roof = shade(col.startsWith('#') ? col : '#888888', .86);
  const k = car.kind;
  if (k === 'van') {
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh - 6, -Wh + 3); c.lineTo(Lh - 13, -Wh + 4); c.lineTo(Lh - 13, Wh - 4); c.lineTo(Lh - 6, Wh - 3); c.fill();
    c.fillStyle = shade('#dad7cf', .95); c.fillRect(-Lh + 2, -Wh + 2, car.L - 17, car.W - 4);
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; for (let x = -Lh + 8; x < Lh - 16; x += 7) { c.beginPath(); c.moveTo(x, -Wh + 3); c.lineTo(x, Wh - 3); c.stroke(); }
    c.fillStyle = '#c0392b'; c.font = '700 6px sans-serif'; c.save(); c.rotate(Math.PI / 2); c.restore();
  } else if (k === 'pickup') {
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh - 10, -Wh + 3); c.lineTo(Lh - 17, -Wh + 4); c.lineTo(Lh - 17, Wh - 4); c.lineTo(Lh - 10, Wh - 3); c.fill();
    c.fillStyle = roof; c.fillRect(Lh - 26, -Wh + 3, 9, car.W - 6);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-Lh + 3, -Wh + 3, car.L - 32, car.W - 6);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let x = -Lh + 7; x < Lh - 30; x += 5) { c.beginPath(); c.moveTo(x, -Wh + 4); c.lineTo(x, Wh - 4); c.stroke(); }
  } else {
    const long = k === 'suv' ? 1 : 0;
    c.fillStyle = glass; c.beginPath(); c.moveTo(Lh * .62, -Wh + 3); c.lineTo(Lh * .22, -Wh + 3.5); c.lineTo(Lh * .22, Wh - 3.5); c.lineTo(Lh * .62, Wh - 3); c.closePath(); c.fill();
    c.fillStyle = roof; rr(c, -Lh * (long ? .62 : .45), -Wh + 3.2, Lh * (long ? .84 : .67), car.W - 6.4, 3); c.fill();
    c.fillStyle = glass; c.beginPath(); c.moveTo(-Lh * (long ? .62 : .45), -Wh + 3.5); c.lineTo(-Lh * (long ? .8 : .72), -Wh + 4); c.lineTo(-Lh * (long ? .8 : .72), Wh - 4); c.lineTo(-Lh * (long ? .62 : .45), Wh - 3.5); c.closePath(); c.fill();
    if (k === 'taxi') { c.fillStyle = '#c63b35'; rr(c, -Lh * .45, -Wh + 3.2, Lh * .67, car.W - 6.4, 3); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(-4, -3, 6, 6); }
    if (k === 'police') { c.fillStyle = '#1f6b46'; c.fillRect(-Lh + 4, -Wh, car.L - 8, 3); c.fillRect(-Lh + 4, Wh - 3, car.L - 8, 3); const on = car.siren && (G.time * 6 | 0) % 2; c.fillStyle = on ? '#ff3030' : '#5a1010'; c.fillRect(-4, -Wh + 4, 5, Wh - 4); c.fillStyle = !on && car.siren ? '#3070ff' : '#10205a'; c.fillRect(-4, 0, 5, Wh - 4); }
  }
  c.fillStyle = '#fff4d2'; c.fillRect(Lh - 3, -Wh + 2, 3, 4); c.fillRect(Lh - 3, Wh - 6, 3, 4);
  c.fillStyle = car.brakeT > 0 ? '#ff2a2a' : '#8c1a1a'; c.fillRect(-Lh, -Wh + 2, 2.5, 4.5); c.fillRect(-Lh, Wh - 6.5, 2.5, 4.5);
  if (car.hp < 45) { c.fillStyle = 'rgba(20,20,20,.35)'; c.beginPath(); c.arc(Lh * .4, -2, 6, 0, TAU); c.fill(); }
  c.restore();
  if (car.hp < 35 && Math.random() < .25) puff(car.x + Math.cos(car.a) * car.L * .35, car.y + Math.sin(car.a) * car.L * .35, { vx: (Math.random() - .5) * 10, vy: -12, s: 5, s2: 18, c: car.hp < 15 ? '#2a2a2a' : '#8a8a8a', a: .4, L: 1.4 });
}
function carLights(car) {
  if (car.parked && !car.siren) return;
  const fx = Math.cos(car.a), fy = Math.sin(car.a);
  addLight(car.x + fx * car.L * .45, car.y + fy * car.L * .45, 300, '#fff0cc', .55, car.a, .38);
  addLight(car.x - fx * car.L * .5, car.y - fy * car.L * .5, car.brakeT > 0 ? 80 : 50, '#ff2a2a', car.brakeT > 0 ? .55 : .3);
  if (car.siren) { const on = (G.time * 6 | 0) % 2; addLight(car.x, car.y, 180, on ? '#ff3030' : '#3a6bff', .7); }
}
function carGlow(c, car) {
  const fx = Math.cos(car.a), fy = Math.sin(car.a), rx = -fy, ry = fx;
  if (!car.parked || car.siren) {
    for (const s of [-1, 1]) { glow(c, car.x + fx * car.L / 2 + rx * s * car.W * .3, car.y + fy * car.L / 2 + ry * s * car.W * .3, 9, '#fff2cc', .9); glow(c, car.x - fx * car.L / 2 + rx * s * car.W * .3, car.y - fy * car.L / 2 + ry * s * car.W * .3, car.brakeT > 0 ? 11 : 7, '#ff2020', .9); }
  }
  if (car.siren) { const on = (G.time * 6 | 0) % 2; glow(c, car.x + rx * 4, car.y + ry * 4, 22, on ? '#ff3030' : '#4070ff', 1); }
  if (car.kind === 'taxi') glow(c, car.x, car.y, 8, '#ffe9a8', .6);
}

/* ---------- traffic (cars that follow the road graph and drive on the right) ---------- */
const DIRV = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
const TRAF = { want: 0, hornT: 0 };
function focusObj() { return P.mode === 'car' && P.car ? P.car : P; }
function laneOff(n, dir, lane) { const w = dir % 2 === 0 ? n.vw : n.hw; return (w >= 4 ? (lane ? 1.5 : .5) : .5) * T; }
function spawnTraffic() {
  const L = G.level, N = L.nodes, f = focusObj(), vb = viewBounds(80);
  for (let tries = 0; tries < 25; tries++) {
    const A = N[Math.floor(Math.random() * N.length)]; const dirs = [0, 1, 2, 3].filter(k => A.nb[k] != null); if (!dirs.length) continue;
    const dir = dirs[Math.floor(Math.random() * dirs.length)], B = N[A.nb[dir]], d = DIRV[dir];
    const w = dir % 2 === 0 ? A.vw : A.hw, lane = w >= 4 && Math.random() < .5 ? 1 : 0, off = laneOff(A, dir, lane);
    const len = dist(A.x, A.y, B.x, B.y), t = .15 + Math.random() * .7, x = A.x + d.x * len * t - d.y * off, y = A.y + d.y * len * t + d.x * off;
    const dd = dist(x, y, f.x, f.y); if (dd < 650 || dd > 1500) continue;
    if (x > vb.x0 && x < vb.x1 && y > vb.y0 && y < vb.y1) continue;
    if (G.cars.some(c => dist(c.x, c.y, x, y) < 90)) continue;
    const r = Math.random(), kind = r < .55 ? 'sedan' : r < .82 ? 'taxi' : r < .94 ? 'suv' : 'van';
    const c = new Car(kind, x, y, Math.atan2(d.y, d.x)); c.ai = { type: 'traffic', from: A.id, to: B.id, dir, lane }; c.vx = d.x * 120; c.vy = d.y * 120; c.grip = 10;
    G.cars.push(c); return;
  }
}
function trafficStep(dt) {
  if (!TRAF.want || !G.level.nodes) return;
  const f = focusObj();
  for (let i = G.cars.length - 1; i >= 0; i--) { const c = G.cars[i]; if (c.ai && c.ai.type === 'traffic' && dist(c.x, c.y, f.x, f.y) > 1700) G.cars.splice(i, 1); }
  const n = G.cars.filter(c => c.ai && c.ai.type === 'traffic').length;
  if (n < TRAF.want) spawnTraffic();
  TRAF.hornT -= dt;
}
function trafficAI(c, dt) {
  const N = G.level.nodes, ai = c.ai; let A = N[ai.from], B = N[ai.to]; const d = DIRV[ai.dir];
  const off = laneOff(A, ai.dir, ai.lane), len = dist(A.x, A.y, B.x, B.y), t = (c.x - A.x) * d.x + (c.y - A.y) * d.y;
  if (t > len - T * .35) {
    const back = (ai.dir + 2) % 4, opts = [0, 1, 2, 3].filter(k => B.nb[k] != null && k !== back);
    let nd = opts.length ? (opts.includes(ai.dir) && Math.random() < .55 ? ai.dir : opts[Math.floor(Math.random() * opts.length)]) : back;
    ai.lane = (nd % 2 === 0 ? B.vw : B.hw) >= 4 ? ai.lane : 0; ai.from = B.id; ai.to = B.nb[nd]; ai.dir = nd; return;
  }
  const look = 50 + Math.abs(c.fwd()) * .22;
  const tx = A.x + d.x * (t + look) - d.y * off, ty = A.y + d.y * (t + look) + d.x * off;
  const steer = clamp(angDiff(c.a, Math.atan2(ty - c.y, tx - c.x)) * 2.6, -1, 1);
  const wide = (ai.dir % 2 === 0 ? A.vw : A.hw) >= 4;
  let target = wide ? 230 : 150;
  if (len - t < 140) target = Math.min(target, 95);
  const fx = Math.cos(c.a), fy = Math.sin(c.a); let block = 1e9, byP = false;
  const others = G.cars; const f = focusObj();
  for (const o of others) { if (o === c) continue; const rx = o.x - c.x, ry = o.y - c.y; const fd = rx * fx + ry * fy; if (fd <= 0 || fd > 120) continue; if (Math.abs(-rx * fy + ry * fx) < 24) { if (fd < block) { block = fd; byP = o === P.car; } } }
  if (P.mode === 'foot') { const rx = P.x - c.x, ry = P.y - c.y, fd = rx * fx + ry * fy; if (fd > 0 && fd < 100 && Math.abs(-rx * fy + ry * fx) < 22 && fd < block) { block = fd; byP = true; } }
  if (block < 120) target = block < 54 ? 0 : (block - 54) * 2.2;
  if (c.wait > 3.5) target = Math.max(target, 70);
  if (Math.abs(c.fwd()) < 6 && target === 0) c.wait = (c.wait || 0) + dt; else if (c.sp > 25) c.wait = 0;
  if (byP && c.wait > 1.2 && TRAF.hornT <= 0 && dist(c.x, c.y, f.x, f.y) < 400) { AU.sfx('horn'); TRAF.hornT = 3; }
  const v = c.fwd(); carDrive(c, v < target - 8 ? 1 : v > target + 8 ? -1 : 0, steer, false, dt);
}

/* ---------- pursuit (police and Kesar's SUVs) ---------- */
function nearestNode(x, y) { let b = null, bd = 1e12; for (const n of G.level.nodes) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; b = n; } } return b; }
function nodeRoute(from, to) {
  const N = G.level.nodes, prev = new Map([[from.id, -1]]), q = [from.id];
  while (q.length) { const i = q.shift(); if (i === to.id) break; for (const j of N[i].nb) if (j != null && !prev.has(j)) { prev.set(j, i); q.push(j); } }
  if (!prev.has(to.id)) return null; const out = []; for (let i = to.id; i !== -1; i = prev.get(i)) out.push(N[i]); return out.reverse();
}
function chaseAI(c, dt, tg) {
  const L = G.level, d = dist(c.x, c.y, tg.x, tg.y);
  let ax = tg.x + (tg.vx || 0) * .45, ay = tg.y + (tg.vy || 0) * .45;
  const los = d < 650 && losClear(L, c.x, c.y, tg.x, tg.y, false);
  if (!los && L.nodes) {
    c.repath -= dt;
    if (c.repath <= 0 || !c.nav) {
      c.repath = .6; const ns = nearestNode(c.x, c.y), nt = nearestNode(tg.x, tg.y), r = ns && nt ? nodeRoute(ns, nt) : null;
      if (r && r.length > 1) { let k = 0; if (dist(c.x, c.y, r[0].x, r[0].y) < 70 || Math.abs(angDiff(c.a, Math.atan2(r[0].y - c.y, r[0].x - c.x))) > 1.9) k = 1; c.nav = r[k]; }
      else c.nav = null;
    }
    if (c.nav) { ax = c.nav.x; ay = c.nav.y; if (dist(c.x, c.y, ax, ay) < 60) c.repath = 0; }
  } else c.nav = null;
  const want = Math.atan2(ay - c.y, ax - c.x), diff = angDiff(c.a, want);
  let steer = clamp(diff * 2.4, -1, 1), thr = 1;
  const look = 55 + c.sp * .28;
  for (const s of [-.5, .5]) if (L.solidAt(c.x + Math.cos(c.a + s) * look, c.y + Math.sin(c.a + s) * look)) steer -= Math.sign(s) * .9;
  if (L.solidAt(c.x + Math.cos(c.a) * look, c.y + Math.sin(c.a) * look)) { thr = .45; }
  if (Math.abs(diff) > 2.2 && d < 160) thr = .5;
  if (c.sp < 22 && !G.scene) c.stuck += dt; else c.stuck = 0;
  if (c.stuck > 1.1) { c.rev = .9; c.stuck = 0; }
  if (c.rev > 0) { c.rev -= dt; thr = -1; steer = -steer; }
  const base = CARK[c.kind].maxV * (c.boost || 1);
  c.maxV = base * (d > 700 ? 1.12 : d < 200 ? .96 : 1);
  carDrive(c, thr, clamp(steer, -1, 1), false, dt);
}

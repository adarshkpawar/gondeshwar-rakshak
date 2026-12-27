# 🛕 गोंदेश्वर रक्षक (Gondeshwar Rakshak)

सिन्नर (नाशिक) येथील **गोंदेश्वर मंदिर** परिसरात घडणारा 3D अ‍ॅक्शन गेम. तमासुराच्या सावली सेनेने शिखरावरचा सुवर्ण कलश चार तुकड्यांत तोडला आहे. चार उपमंदिरांतून तुकडे परत आणा, तमासुराला हरवा आणि कलश पुन्हा शिखरावर बसवा. *(कथा पूर्णपणे काल्पनिक आहे.)*

## खेळा
`index.html` ब्राउझरमध्ये उघडा. ही एकच स्वतंत्र फाईल आहे; इंटरनेट किंवा server लागत नाही.

| क्रिया | Computer | Mobile |
|---|---|---|
| चालणे | WASD / बाण | joystick |
| कॅमेरा | mouse | स्क्रीन ओढा |
| वार (३ चा combo) | Click / J | ⚔️ |
| उडी / गुंडाळी | Space / Shift | ⤴ / 🌀 |
| त्रिशूळ तेज (पिवळी पट्टी भरल्यावर) | Right-click / Q | 🔱 |
| थांबा / आवाज | P / M | 🔊 |

## GitHub Pages वर online
Repository → **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
(Free account वर Pages साठी repository **public** असावी लागते; तेव्हा `assets/characters` मधील चित्रेही सर्वांना दिसतील.)

## स्वतःचे पात्र
- **गेममधून:** “माझे पात्र” निवडा → नाव, शर्टचा रंग, फोटो द्या (फक्त तुमच्या browser मध्ये साठतो).
- **कायमचे:** चित्र `assets/characters/` मध्ये टाका, `src/chars.js` मधील `HEROES` मध्ये entry वाढवा, मग:

```bash
npm install
npm run build
```

## रचना
`src/world.js` मंदिर व परिसर · `src/chars.js` पात्रे व शत्रू · `src/game.js` खेळ · `src/audio.js` आवाज · `src/template.html` UI

## संदर्भ
मंदिराचे स्थळचित्रण (व्हिडिओ, @kiran_harak) आणि सार्वजनिक माहिती: १२५×९५ फूट जगती, पंचायतन रचना (शिव + गणेश, विष्णू, सूर्य, पार्वती), भूमिज शिखर, समोर नंदी मंडप. 3D मॉडेल ही **कलात्मक पुनर्रचना** आहे, मोजमापावर आधारित survey नाही. उपमंदिरांची नेमकी देवता-स्थाने खेळासाठी ठरवलेली आहेत. संदर्भ व्हिडिओ या repository मध्ये नाहीत.

3D engine: [three.js](https://threejs.org) (MIT).

## पात्रांचे 3D model

मानवी mesh, सांगाडा आणि weights [MakeHuman](http://www.makehumancommunity.org) च्या CC0 assets वरून `tools/make_human.py` ने तयार केले आहेत (`assets/human/`).

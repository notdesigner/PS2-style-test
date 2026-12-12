# PS2 style test

[Canlı demoyu aç](https://ps2style-character.vercel.app)

Three.js ile hazırlanmış, orman deresinin kıyısında geçen etkileşimli bir karakter sahnesi. Model, dokular ve animasyon tek bir HTML dosyasına gömülüdür. Çevrimdışı izlemek için `index.html` dosyasını WebGL 2 destekleyen bir tarayıcıda aç.

![Orman sahnesi](preview.png)

## Kontroller

| Hareket | Kontrol |
| --- | --- |
| Kamerayı döndür | Sol tuşla veya tek parmakla sürükle |
| Yakınlaştır veya uzaklaştır | Fare tekerleği veya iki parmak |
| Karakteri göster veya gizle | C |
| Animasyonu duraklat veya sürdür | I |
| Otomatik dönüşü aç veya kapat | Boşluk |
| İlk kadraja dön | R |
| Görüntüyü PNG olarak kaydet | P |

## Geliştirme

Kaynakları düzenledikten sonra Node.js ve npm ile demoyu yeniden derle.

```sh
npm ci
npm run build
```

`src/forest` araziyi, dereyi, bitki örtüsünü, ışığı ve kamera kontrollerini içerir. `src/tpose` sayfa şablonunu ve GLB yükleyicisini barındırır. İki karakter modeli `assets` klasöründedir.

Chrome kuruluysa `npm test` çevrimdışı açılışı, animasyonu ve kamera hareketlerini sınar. Farklı bir Chromium kurulumu için `CHROME_PATH` ortam değişkenini kullanabilirsin.

Bitki ve kaya yerleşimleri değiştiğinde `npm run rebuild:plants` ile kesişen yaprakları yeniden hesapla. `npm run check:plants` ile sonucu doğrula.

## Kaynaklar

- [Three.js](https://github.com/mrdoob/three.js) ve GLTFLoader. MIT lisans metni derlenen dosyaya eklenir.
- Kol ve el geometrisinde [MakeHuman](https://github.com/makehumancommunity/makehuman) hm08 ve makro hedeflerinden yararlanıldı.
- Poly Haven yüzey dokuları — [Bark Brown 02](https://polyhaven.com/a/bark_brown_02), [Tree Bark 03](https://polyhaven.com/a/tree_bark_03), [Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01), [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02), [Rock 3](https://polyhaven.com/a/rock_3), [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01).

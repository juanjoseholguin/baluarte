# Baluarte

[Play it in the browser](https://baluarte-game.vercel.app)

![Title screen](docs/title.jpg)

An original open-world game set in Santa Brisa, an invented walled city by the sea. Someone is cutting the light and the water so that people sell their houses for coins. Teo Arrieta, who delivers parcels by motorbike, starts to follow him.

Six story missions and eight side jobs (races, deliveries, a chiva tour, a night boat run and more), a city to walk, ride and sail, taxi fares, four radio stations, people to talk to, tropical rain, a photo mode, a tailor, a bike workshop and twenty kites to find. English and Spanish.

| | | |
|---|---|---|
| ![](docs/1.jpg) | ![](docs/2.jpg) | ![](docs/3.jpg) |

## Play

`npm install`, then `npm run dev`.

The controls are listed in the menu. Touch controls on phones.

## How it is made

- three.js and Vite, no engine.
- The people are sculpted in code (`tools/bake.mjs`): blended volumes turned into meshes, then simplified.
- The city, the vehicles and the shops are built in code too.
- All sound is made for the game; the music is composed with `tools/musica.py`.

City, characters, names, story and music are original. Textures come from [Poly Haven](https://polyhaven.com) (CC0). Type: Bowlby One and Rubik (OFL).

By Juan José Holguín. Made with the help of AI tools.

import biryani from '../assets/dishes/biryani.svg';
import bread from '../assets/dishes/bread.svg';
import coffee from '../assets/dishes/coffee.svg';
import curry from '../assets/dishes/curry.svg';
import dosa from '../assets/dishes/dosa.svg';
import idli from '../assets/dishes/idli.svg';
import kebab from '../assets/dishes/kebab.svg';
import meal from '../assets/dishes/meal.svg';
import noodles from '../assets/dishes/noodles.svg';
import pizza from '../assets/dishes/pizza.svg';
import plainDosa from '../assets/dishes/plain-dosa.svg';
import thali from '../assets/dishes/thali.svg';
import vada from '../assets/dishes/vada.svg';

// The first matching pattern decides the picture, so narrow patterns come before wide ones.
const DISH_TYPES = [
  { label: 'Dosa', pattern: /masala dosa/i, image: dosa },
  { label: 'Dosa', pattern: /dosa|uttapam/i, image: plainDosa },
  { label: 'Idli', pattern: /idli/i, image: idli },
  { label: 'Vada', pattern: /vada|doughnut|donut/i, image: vada },
  { label: 'Pizza', pattern: /pizza|margherita/i, image: pizza },
  { label: 'Biryani', pattern: /biryani|biriyani|pulao|fried rice/i, image: biryani },
  { label: 'Thali', pattern: /thali|meals/i, image: thali },
  { label: 'Noodles', pattern: /noodle|chow ?mein|pasta|ramen/i, image: noodles },
  { label: 'Kebab', pattern: /kebab|kabab|tikka(?! masala)|tandoori/i, image: kebab },
  { label: 'Bread', pattern: /roti|naan|paratha|chapati|kulcha|bread/i, image: bread },
  { label: 'Drinks', pattern: /coffee|tea|chai/i, image: coffee },
  { label: 'Curry', pattern: /curry|paneer|dal|masala|sambar|korma/i, image: curry },
];

const getDishType = (dishName) => DISH_TYPES.find(({ pattern }) => pattern.test(dishName));

const getDishImage = (dishName = '') => getDishType(dishName)?.image ?? meal;

// Lists each kind of dish once, with a picture for it.
const getDishLabels = (dishNames) => {
  const images = new Map();
  dishNames.forEach((name) => {
    const type = getDishType(name);
    if (type && !images.has(type.label)) {
      images.set(type.label, type.image);
    }
  });
  return [...images].map(([label, image]) => ({ label, image }));
};

const hasDishLabel = (dishNames, label) => dishNames.some((name) => getDishType(name)?.label === label);

export { getDishImage, getDishLabels, hasDishLabel };

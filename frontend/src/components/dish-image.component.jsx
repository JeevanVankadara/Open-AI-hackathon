import { getDishImage } from '../utils/dish';

const DishImage = ({ name, className = '' }) => (
  <img src={getDishImage(name)} alt="" className={`aspect-square max-w-none shrink-0 ${className}`} />
);

export default DishImage;

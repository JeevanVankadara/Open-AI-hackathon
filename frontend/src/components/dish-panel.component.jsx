import DishImage from './dish-image.component';
import LeafPanel from './leaf-panel.component';

const DishPanel = ({ name, className = '', imageClassName = '' }) => (
  <LeafPanel vein="middle" className={`rounded-2xl ${className}`}>
    <DishImage
      name={name}
      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${imageClassName}`}
    />
  </LeafPanel>
);

export default DishPanel;

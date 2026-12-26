import { getButtonStyle } from '../utils/button-style';

const Button = ({ variant, size, className = '', type = 'button', ...props }) => (
  <button type={type} className={`${getButtonStyle(variant, size)} ${className}`} {...props} />
);

export default Button;

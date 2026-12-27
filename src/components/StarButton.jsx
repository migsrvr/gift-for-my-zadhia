import ClickSpark from './ClickSpark.jsx';
import StarBorder from './StarBorder.jsx';
import { calm } from '../lib/waapi.js';

/* The main pill buttons: a slow star runs around the outline (StarBorder) and
   a small burst of stars answers each tap (ClickSpark). Geometry and text
   styling come from .star-wrap / .star-btn in styles/index.css. */
export default function StarButton({
  children,
  className = '',
  wrapClassName = '',
  ...rest
}) {
  return (
    <ClickSpark
      className={`star-wrap ${wrapClassName}`.trim()}
      sparkColor={['#FFF7F0', '#F8C0D4', '#DD82A8', '#9E1B46']}
      sparkSize={9}
      sparkRadius={34}
      sparkCount={8}
      sparkWidth={2}
      duration={520}
      easing="ease-out"
      shape="star"
      randomness={0.35}
      glow={0.25}
      disabled={calm}
    >
      <StarBorder
        as="button"
        className={`star-btn ${className}`.trim()}
        theme="light"
        color="#9E1B46"
        trailColor="#C85582"
        backgroundColor="#FFF7F0"
        borderColor="rgba(86, 11, 40, 0.14)"
        textColor="#9E1B46"
        duration={5.2}
        thickness={1.4}
        radius={99}
        trailLength={0.34}
        stars={1}
        glow={0.45}
        sparkle
        hover="lap"
        clickPulse
        {...rest}
      >
        {children}
      </StarBorder>
    </ClickSpark>
  );
}

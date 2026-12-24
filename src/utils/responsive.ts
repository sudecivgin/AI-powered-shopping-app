import { Dimensions, PixelRatio } from "react-native";

const { width, height } = Dimensions.get("window");

const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

export const scaleWidth = (size: number) => {
  return (width / guidelineBaseWidth) * size;
};

export const scaleHeight = (size: number) => {
  return (height / guidelineBaseHeight) * size;
};

export const scaleFontSize = (size: number) => {
  const scale = width / guidelineBaseWidth;
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};



















/* eslint-disable */
// @ts-nocheck
module.exports = {
  createNativeStackNavigator: () => ({
    Navigator: (props) => props.children,
    Screen: () => null,
  }),
};
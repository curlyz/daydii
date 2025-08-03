// React DOM polyfill for React Native
// This file provides stub implementations for react-dom functions that don't make sense in React Native

// Mock createPortal for React Native
const createPortal = (children, container) => {
  console.warn('createPortal is not supported in React Native environment');
  return children;
};

// Mock render function
const render = () => {
  console.warn('render is not supported in React Native environment');
};

// Mock unmountComponentAtNode
const unmountComponentAtNode = () => {
  console.warn(
    'unmountComponentAtNode is not supported in React Native environment'
  );
  return true;
};

// Mock findDOMNode
const findDOMNode = () => {
  console.warn('findDOMNode is not supported in React Native environment');
  return null;
};

module.exports = {
  createPortal,
  render,
  unmountComponentAtNode,
  findDOMNode,
};

// Also support named exports
module.exports.createPortal = createPortal;
module.exports.render = render;
module.exports.unmountComponentAtNode = unmountComponentAtNode;
module.exports.findDOMNode = findDOMNode;

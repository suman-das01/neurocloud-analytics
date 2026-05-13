import { useContext } from 'react';
import { UIContext } from '../context/UIContext.jsx';

export function useUI() {
  return useContext(UIContext);
}

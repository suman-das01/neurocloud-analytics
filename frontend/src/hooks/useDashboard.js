import { useContext } from 'react';
import { DashboardContext } from '../context/DashboardContext.jsx';

export function useDashboard() {
  return useContext(DashboardContext);
}

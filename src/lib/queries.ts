import { useQuery } from '@tanstack/react-query';
import { getCategories, getPlaces, getWarehouses } from './api';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 2 * 60 * 1000 });
export const useWarehouses = () => useQuery({ queryKey: ['warehouses'], queryFn: getWarehouses, staleTime: 0, refetchOnMount: 'always' }); // names and places must never be old
export const usePlaces = () => useQuery({ queryKey: ['places'], queryFn: getPlaces, staleTime: 5 * 60 * 1000 });

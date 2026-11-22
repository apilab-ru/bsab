import { useDispatch } from 'react-redux';
import { type AppStore } from './store';
import { type AsyncThunkAction } from '@reduxjs/toolkit';

type ThunkDispatch = (action: AsyncThunkAction<any, any, any>) => void;

export type AppDispatch = typeof AppStore.dispatch & ThunkDispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;

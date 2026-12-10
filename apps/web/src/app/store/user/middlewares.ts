import { createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { AuthError } from '../../models/auth-error';
import { usersApiService } from '../../services/users-api.service';
import { addNotification, setConfig, setUser } from './store';
import { type UserAuthParams, type UserRegParams } from '@bsab/api/user/user';

const AUTH_ERRORS: Record<string, AuthError> = {
   notFound: AuthError.wrongCredentials,
   userAlreadyExisted: AuthError.emailExists,
   notFillData: AuthError.emptyFields,
};

/**
 * Turns the error code of the server into a message for the user.
 */
function createAuthError(error: unknown): Error {
   const code = axios.isAxiosError(error) ? error.response?.data?.error : null;

   return new Error(AUTH_ERRORS[code] || AuthError.unavailable);
}

export const userLoad = createAsyncThunk('user/load', (_, thunkApi) => {
   const user = usersApiService.load();
   const config = usersApiService.loadConfig();

   thunkApi.dispatch(setConfig(config));
   thunkApi.dispatch(setUser(user));
});

export const userRegistration = createAsyncThunk<void, UserRegParams>(
   'user/reg',
   async (param, thunkApi) => {
      // The response can contain more fields. Keep only the fields of the user.
      const { id, token, name, email } = await usersApiService
         .registration(param)
         .catch((error) => Promise.reject(createAuthError(error)));
      const user = { id, token, name, email };

      thunkApi.dispatch(
         addNotification({
            message: 'Registration successful',
            type: 'success',
         })
      );

      usersApiService.setUser(user);
      thunkApi.dispatch(setUser(user));
   }
);

export const userLogin = createAsyncThunk<void, UserAuthParams>(
   'user/login',
   async (params, thunkApi) => {
      return usersApiService
         .login(params)
         .then((user) => {
            thunkApi.dispatch(
               addNotification({
                  message: 'Login successful',
                  type: 'success',
               })
            );

            usersApiService.setUser(user);
            thunkApi.dispatch(setUser(user));
         })
         .catch((error) => Promise.reject(createAuthError(error)));
   }
);

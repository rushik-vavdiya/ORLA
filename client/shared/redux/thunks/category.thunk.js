import {
  createAsyncThunk
} from '@reduxjs/toolkit';
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  uploadCategoryImage,
  deleteCategoryImage
} from '../../api/category.api.js';



export const getAllCategoriesThunk = createAsyncThunk(
    "category/getCategories",
    async (_, {rejectWithValue}) => {
        try {
            const response = await getAllCategories();
            const result = response.data.data;
            return result;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data || error.message || 'Request failed'
            );
        }
    },
    {
      condition: (force, { getState }) => {
        if (force) return true
        return !getState().category.loading
      }
    }
);


export const createCategoryThunk = createAsyncThunk(
    "category/createCategory",
    async (categoryData, {rejectWithValue}) => {
        try {
            const response = await createCategory(categoryData);
            const result = response.data.data;
            return result;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.message || 'Request failed'
            );
        }
    }
);


export const updateCategoryThunk = createAsyncThunk(
    "category/updateCategory",
    async ({id, categoryData}, {rejectWithValue}) => {
        try {
            const response = await updateCategory(id, categoryData);
            const result = response.data.data;
            return result;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.message || 'Request failed'
            );
        }
    }
);


export const deleteCategoryThunk = createAsyncThunk(
    "category/deleteCategory",
    async (id, {rejectWithValue}) => {
        try {
            await deleteCategory(id);
            return id;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.message || 'Request failed'
            );
        }
    }
);


export const uploadCategoryImageThunk = createAsyncThunk(
    "category/uploadImage",
    async ({id, type, file}, {rejectWithValue}) => {
        try {
            const response = await uploadCategoryImage(id, type, file);
            return response.data.data;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.message || 'Request failed'
            );
        }
    }
);


export const deleteCategoryImageThunk = createAsyncThunk(
    "category/deleteImage",
    async ({id, type}, {rejectWithValue}) => {
        try {
            const response = await deleteCategoryImage(id, type);
            return response.data.data;
        }
        catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.message || 'Request failed'
            );
        }
    }
);

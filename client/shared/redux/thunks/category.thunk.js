import {
  createAsyncThunk
} from '@reduxjs/toolkit';
import {
  getAllCategories,
  createCategory,
  updateCategory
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

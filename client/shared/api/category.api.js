import { Api } from './client'



export const getAllCategories = () => Api.get('/categories');

export const getCategoryById = (id) => Api.get(`/categories/${id}`);

export const createCategory = (categoryData) => Api.post('/categories', categoryData);

export const updateCategory = (id, categoryData) => Api.patch(`/categories/${id}`, categoryData);

export const deleteCategory = (id) => Api.delete(`/categories/${id}`);

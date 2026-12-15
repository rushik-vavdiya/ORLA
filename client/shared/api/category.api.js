import { Api } from './client'



export const getAllCategories = () => Api.get('/categories');

export const createCategory = (categoryData) => Api.post('/categories', categoryData);

export const updateCategory = (id, categoryData) => Api.patch(`/categories/${id}`, categoryData);

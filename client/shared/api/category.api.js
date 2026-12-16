import { Api, cachedGet, multipartConfig } from './client'



export const getAllCategories = () => cachedGet('/categories', { maxAge: 24 * 60 * 60 * 1000 });

export const createCategory = (categoryData) => Api.post('/categories', categoryData);

export const updateCategory = (id, categoryData) => Api.patch(`/categories/${id}`, categoryData);

export const deleteCategory = (id) => Api.delete(`/categories/${id}`);

// type is 'banner' or 'main'
export const uploadCategoryImage = (id, type, file) => {
  const formData = new FormData();
  formData.append('image', file);

  return Api.put(`/categories/${id}/images/${type}`, formData, multipartConfig);
};

export const deleteCategoryImage = (id, type) => Api.delete(`/categories/${id}/images/${type}`);

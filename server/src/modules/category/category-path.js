import Category from "./category.model.js";

/**
 * A category path is slugs from the top category down to itself.
 * Example: "men/jeans/cotton-jeans"
 *
 * Call refreshPaths() after any tree change (create / move / deactivate).
 */
export const refreshPaths = async () => {
  const categories = await Category.find().select("slug parent path").lean();
  const byId = new Map(
    categories.map((category) => [String(category._id), category])
  );

  for (const category of categories) {
    const slugs = [];
    let current = category;

    // Walk up the tree; guard against cycles with slug check
    while (current && !slugs.includes(current.slug)) {
      slugs.unshift(current.slug);
      current = byId.get(String(current.parent));
    }

    const path = slugs.join("/");

    if (path !== category.path) {
      await Category.updateOne({ _id: category._id }, { path });
    }
  }
};

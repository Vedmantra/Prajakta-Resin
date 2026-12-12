// Home: photo hero, the two masterclasses and our newest products.
bootPage(async () => {
  mountMiniCourses(document.getElementById('home-courses'));
  await loadStore();
  mountProductCards(document.getElementById('home-shop'), PRODUCTS.slice(0, 4));
});

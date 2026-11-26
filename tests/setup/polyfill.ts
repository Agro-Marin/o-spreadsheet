//@ts-ignore
Object.groupBy ??= function (values, keyFinder) {
  //@ts-ignore
  return values.reduce((a, b) => {
    //@ts-ignore
    const key = typeof keyFinder === "function" ? keyFinder(b) : b[keyFinder];

    if (!a[key]) {
      a[key] = [b];
    } else {
      a[key] = [...a[key], b];
    }

    return a;
  }, {});
};

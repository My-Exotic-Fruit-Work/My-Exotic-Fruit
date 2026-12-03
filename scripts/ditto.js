function fixBody(file, script, files) {
  /* matches for
    $ditto
    anything
    ditto^
  */
  return file.body.replace(
    /\s*\$ditto(?:\*(\d+))?(.*?)\s*ditto\^/gs,
    (_, count, content) => content.repeat(Number(count) || 2)
  );
}

module.exports = { fixBody };
export default function Photo({ name, alt, src }) {
  return (
    <figure className="photo">
      <img src={src || `/photos/${name}.jpg`} alt={alt} />
    </figure>
  );
}

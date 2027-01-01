export default function Photo({ name, alt }) {
  return (
    <figure className="photo">
      <img src={`/photos/${name}.jpg`} alt={alt} />
    </figure>
  );
}

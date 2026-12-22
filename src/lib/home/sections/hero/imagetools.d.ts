// Types enhanced-img imports with directives, which put `enhanced` last (`hero-ridge-far.webp?w=2172;1600&quality=55&enhanced`);
// the stock `*?enhanced` only covers a bare `?enhanced`.
declare module '*&enhanced' {
	const value: import('@sveltejs/enhanced-img').Picture;
	export default value;
}

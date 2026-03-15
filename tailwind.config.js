export default {
  content: ["./index.html","./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy:  '#0B2C4A',
        teal:  '#0E7C8B',
        teal2: '#14B8CC',
        clinic: { 50:'#f0fdfa', 100:'#ccfbf1', 500:'#0E7C8B', 900:'#0B2C4A' }
      },
      fontFamily: { display: ["'Playfair Display'","serif"] }
    }
  },
  plugins: []
}

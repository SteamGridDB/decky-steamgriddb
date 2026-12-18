const flipImage = (data: string): Promise<string> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('Failed to flip asset'));
    ctx.scale(-1, 1);
    ctx.drawImage(img, -canvas.width, 0);
    resolve(canvas.toDataURL('image/png').split(',')[1]);
  };
  img.onerror = () => reject(new Error('Failed to flip asset'));
  img.src = `data:image/png;base64,${data}`;
});

export default flipImage;

export class BinaryWriter {
  constructor() {
    this.chunks = [];
  }

  writeBytes(bytes) {
    this.chunks.push(Buffer.from(bytes));
  }

  writeUInt8(value) {
    const buffer = Buffer.alloc(1);
    buffer.writeUInt8(value);
    this.chunks.push(buffer);
  }

  writeUInt16(value) {
    const buffer = Buffer.alloc(2);
    buffer.writeUInt16LE(value);
    this.chunks.push(buffer);
  }

  writeUInt32(value) {
    const buffer = Buffer.alloc(4);
    buffer.writeUInt32LE(value);
    this.chunks.push(buffer);
  }

  writeUInt64(value) {
    const buffer = Buffer.alloc(8);
    buffer.writeBigUInt64LE(BigInt(value));
    this.chunks.push(buffer);
  }

  toUint8Array() {
    return Buffer.concat(this.chunks);
  }
}

export class BinaryReader {
  constructor(bytes) {
    this.bytes = Buffer.from(bytes);
    this.offset = 0;
  }

  readBytes(length) {
    if (this.offset + length > this.bytes.length) {
      throw new RangeError("Unexpected end of buffer");
    }
    const slice = this.bytes.subarray(this.offset, this.offset + length);
    this.offset += length;
    return slice;
  }

  readUInt8() {
    const value = this.bytes.readUInt8(this.offset);
    this.offset += 1;
    return value;
  }

  readUInt16() {
    const value = this.bytes.readUInt16LE(this.offset);
    this.offset += 2;
    return value;
  }

  readUInt32() {
    const value = this.bytes.readUInt32LE(this.offset);
    this.offset += 4;
    return value;
  }

  readUInt64() {
    const value = this.bytes.readBigUInt64LE(this.offset);
    this.offset += 8;
    return Number(value);
  }
}

export function concatBytes(parts) {
  return Buffer.concat(parts.map((part) => Buffer.from(part)));
}

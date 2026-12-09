// zipstore.js
// A small zip writer and reader for CyborgDesktop: writes a .zip of text files with the store method (no
// compression - packages are JSON and the point is a single downloadable archive), and reads such a zip back.
// Entries written by other tools with the deflate method are read when the browser has DecompressionStream.
// Usage: var objZip = new zipStore(); objZip.add('name.txt', strText); var objBlob = objZip.toBlob();
//        zipStore.read(arrayBuffer, function(arrEntries) {...})  - arrEntries: [{ name, text }]
// (c) 2026 Cyborg Unicorn Pty Ltd.

function zipStore()
{
	var m_arrEntries = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	function utf8Bytes(strText_a)
	{
		var strEncoded = unescape(encodeURIComponent(String(strText_a || '')));
		var arrBytes = new Uint8Array(strEncoded.length);
		var intI = 0;

		for (intI = 0; intI < strEncoded.length; intI++)
		{
			arrBytes[intI] = strEncoded.charCodeAt(intI) & 0xFF;
		}

		return arrBytes;
	}

	function writeUInt16(arrOut_a, intValue_a)
	{
		arrOut_a.push(intValue_a & 0xFF, (intValue_a >>> 8) & 0xFF);
	}

	function writeUInt32(arrOut_a, intValue_a)
	{
		arrOut_a.push(intValue_a & 0xFF, (intValue_a >>> 8) & 0xFF, (intValue_a >>> 16) & 0xFF, (intValue_a >>> 24) & 0xFF);
	}

	function pushBytes(arrOut_a, arrBytes_a)
	{
		var intI = 0;

		for (intI = 0; intI < arrBytes_a.length; intI++)
		{
			arrOut_a.push(arrBytes_a[intI]);
		}
	}

	// MS-DOS date and time of now, as zip wants them
	function dosDateTime()
	{
		var objNow = new Date();
		var intTime = ((objNow.getHours() & 0x1F) << 11) | ((objNow.getMinutes() & 0x3F) << 5) | ((objNow.getSeconds() >> 1) & 0x1F);
		var intDate = (((objNow.getFullYear() - 1980) & 0x7F) << 9) | (((objNow.getMonth() + 1) & 0x0F) << 5) | (objNow.getDate() & 0x1F);

		return { time: intTime, date: intDate };
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.add = function(strName_a, strText_a)
	{
		m_arrEntries.push({ name: String(strName_a || 'file'), bytes: utf8Bytes(strText_a) });
	};

	// the archive as bytes (Uint8Array)
	this.toBytes = function()
	{
		var arrOut = [];
		var arrCentral = [];
		var intI = 0;
		var objEntry = null;
		var arrName = null;
		var intCRC = 0;
		var intOffset = 0;
		var objStamp = dosDateTime();
		var intCentralStart = 0;

		for (intI = 0; intI < m_arrEntries.length; intI++)
		{
			objEntry = m_arrEntries[intI];
			arrName = utf8Bytes(objEntry.name);
			intCRC = zipStore.crc32(objEntry.bytes);
			intOffset = arrOut.length;

			// local file header
			writeUInt32(arrOut, 0x04034B50);
			writeUInt16(arrOut, 20);							// version needed
			writeUInt16(arrOut, 0x0800);						// flags: UTF-8 names
			writeUInt16(arrOut, 0);								// method: store
			writeUInt16(arrOut, objStamp.time);
			writeUInt16(arrOut, objStamp.date);
			writeUInt32(arrOut, intCRC);
			writeUInt32(arrOut, objEntry.bytes.length);
			writeUInt32(arrOut, objEntry.bytes.length);
			writeUInt16(arrOut, arrName.length);
			writeUInt16(arrOut, 0);								// extra length
			pushBytes(arrOut, arrName);
			pushBytes(arrOut, objEntry.bytes);

			// central directory entry
			writeUInt32(arrCentral, 0x02014B50);
			writeUInt16(arrCentral, 20);						// made by
			writeUInt16(arrCentral, 20);						// needed
			writeUInt16(arrCentral, 0x0800);
			writeUInt16(arrCentral, 0);
			writeUInt16(arrCentral, objStamp.time);
			writeUInt16(arrCentral, objStamp.date);
			writeUInt32(arrCentral, intCRC);
			writeUInt32(arrCentral, objEntry.bytes.length);
			writeUInt32(arrCentral, objEntry.bytes.length);
			writeUInt16(arrCentral, arrName.length);
			writeUInt16(arrCentral, 0);							// extra
			writeUInt16(arrCentral, 0);							// comment
			writeUInt16(arrCentral, 0);							// disk
			writeUInt16(arrCentral, 0);							// internal attributes
			writeUInt32(arrCentral, 0);							// external attributes
			writeUInt32(arrCentral, intOffset);
			pushBytes(arrCentral, arrName);
		}

		intCentralStart = arrOut.length;
		pushBytes(arrOut, arrCentral);

		// end of central directory
		writeUInt32(arrOut, 0x06054B50);
		writeUInt16(arrOut, 0);
		writeUInt16(arrOut, 0);
		writeUInt16(arrOut, m_arrEntries.length);
		writeUInt16(arrOut, m_arrEntries.length);
		writeUInt32(arrOut, arrCentral.length);
		writeUInt32(arrOut, intCentralStart);
		writeUInt16(arrOut, 0);

		return new Uint8Array(arrOut);
	};

	this.toBlob = function()
	{
		return new Blob([this.toBytes()], { type: 'application/zip' });
	};
}

// CRC-32 of a byte array (IEEE, as zip uses)
zipStore.crc32 = function(arrBytes_a)
{
	var intCRC = 0xFFFFFFFF;
	var intI = 0;
	var intJ = 0;
	var intC = 0;

	if (!zipStore.m_arrCRCTable)
	{
		zipStore.m_arrCRCTable = [];

		for (intI = 0; intI < 256; intI++)
		{
			intC = intI;

			for (intJ = 0; intJ < 8; intJ++)
			{
				intC = (intC & 1) ? (0xEDB88320 ^ (intC >>> 1)) : (intC >>> 1);
			}

			zipStore.m_arrCRCTable[intI] = intC >>> 0;
		}
	}

	for (intI = 0; intI < arrBytes_a.length; intI++)
	{
		intCRC = zipStore.m_arrCRCTable[(intCRC ^ arrBytes_a[intI]) & 0xFF] ^ (intCRC >>> 8);
	}

	return (intCRC ^ 0xFFFFFFFF) >>> 0;
};

// reads a zip (ArrayBuffer): cb_a([{ name, text }]) - stored entries always; deflated ones when the browser can inflate
zipStore.read = function(objBuffer_a, cb_a)
{
	var objView = new DataView(objBuffer_a);
	var arrBytes = new Uint8Array(objBuffer_a);
	var arrEntries = [];
	var arrPending = [];
	var intPos = 0;
	var intSignature = 0;
	var intMethod = 0;
	var intCompressed = 0;
	var intNameLength = 0;
	var intExtraLength = 0;
	var intFlags = 0;
	var strName = '';
	var arrData = null;
	var intDone = 0;

	function bytesToText(arrData_a)
	{
		var strResult = '';
		var intI = 0;
		var arrChunk = [];

		for (intI = 0; intI < arrData_a.length; intI++)
		{
			arrChunk.push(String.fromCharCode(arrData_a[intI]));
		}

		strResult = arrChunk.join('');

		try
		{
			strResult = decodeURIComponent(escape(strResult));
		}
		catch (e)
		{
		}

		return strResult;
	}

	function finishOne()
	{
		intDone++;

		if ((intDone === arrPending.length) && (typeof cb_a === 'function'))
		{
			cb_a(arrEntries);
		}
	}

	// walk the local headers; the central directory isn't needed for stored or deflated entries without data descriptors
	while ((intPos + 30 <= arrBytes.length) && (objView.getUint32(intPos, true) === 0x04034B50))
	{
		intFlags = objView.getUint16(intPos + 6, true);
		intMethod = objView.getUint16(intPos + 8, true);
		intCompressed = objView.getUint32(intPos + 18, true);
		intNameLength = objView.getUint16(intPos + 26, true);
		intExtraLength = objView.getUint16(intPos + 28, true);
		strName = bytesToText(arrBytes.subarray(intPos + 30, intPos + 30 + intNameLength));
		arrData = arrBytes.subarray(intPos + 30 + intNameLength + intExtraLength, intPos + 30 + intNameLength + intExtraLength + intCompressed);
		intPos = intPos + 30 + intNameLength + intExtraLength + intCompressed;

		if ((intFlags & 0x08) !== 0)
		{
			// a data descriptor follows and the sizes above are zero: not something this reader follows
			intPos = arrBytes.length;
		}
		else if (strName.length > 0 && strName.charAt(strName.length - 1) !== '/')
		{
			arrPending.push({ name: strName, method: intMethod, data: arrData });
		}
	}

	intSignature = arrPending.length;

	if (intSignature === 0)
	{
		if (typeof cb_a === 'function')
		{
			cb_a(arrEntries);
		}
	}
	else
	{
		arrPending.forEach(function(objPending_a)
		{
			if (objPending_a.method === 0)
			{
				arrEntries.push({ name: objPending_a.name, text: bytesToText(objPending_a.data) });
				finishOne();
			}
			else if ((objPending_a.method === 8) && (typeof DecompressionStream === 'function'))
			{
				new Response(new Blob([objPending_a.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(function(strText_a)
				{
					arrEntries.push({ name: objPending_a.name, text: strText_a });
					finishOne();
				}, function()
				{
					finishOne();
				});
			}
			else
			{
				finishOne();
			}
		});
	}
};

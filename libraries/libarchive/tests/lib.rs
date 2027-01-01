extern crate libarchive_drop;
extern crate tempfile;

pub mod util;

use libarchive_drop::archive::{Entry, ExtractOption, ExtractOptions, ReadFilter, ReadFormat};
use libarchive_drop::error::ArchiveError;
use libarchive_drop::reader::{Builder, Reader};
use libarchive_drop::writer;
use std::fs::{self, File};
use std::time::{Duration, UNIX_EPOCH};

// sample.tar.gz contains a single file
const HELLO_NAME: &str = "hello.txt";
const HELLO_CONTENT: &str = "hello, world!\n";
const HELLO_MTIME: u64 = 1449788489;

fn builder() -> Builder {
    let mut builder = Builder::new();
    builder.support_format(ReadFormat::All).unwrap();
    builder.support_filter(ReadFilter::All).unwrap();
    builder
}

#[test]
fn reading_from_file() {
    let tar = util::path::fixture("sample.tar.gz");
    let mut reader = builder().open_file(tar).unwrap();

    {
        let entry = reader.next_header().unwrap();
        assert_eq!(entry.pathname(), HELLO_NAME);
        assert_eq!(entry.size(), HELLO_CONTENT.len() as i64);
    }
    assert!(reader.next_header().is_none());
}

#[test]
fn read_archive_from_stream() {
    let tar = util::path::fixture("sample.tar.gz");
    let mut reader = builder().open_stream(File::open(tar).unwrap()).unwrap();
    let dir = tempfile::tempdir().unwrap();

    let count = writer::Disk::new()
        .write(&mut reader, dir.path().to_str())
        .unwrap();

    assert_eq!(count, HELLO_CONTENT.len());
    let content = fs::read_to_string(dir.path().join(HELLO_NAME)).unwrap();
    assert_eq!(content, HELLO_CONTENT);
}

#[test]
fn extracting_from_file() {
    let tar = util::path::fixture("sample.tar.gz");
    let mut reader = builder().open_file(tar).unwrap();
    let dir = tempfile::tempdir().unwrap();

    writer::Disk::new()
        .write(&mut reader, dir.path().to_str())
        .unwrap();

    let content = fs::read_to_string(dir.path().join(HELLO_NAME)).unwrap();
    assert_eq!(content, HELLO_CONTENT);
}

#[test]
fn extracting_an_archive_with_options() {
    let tar = util::path::fixture("sample.tar.gz");
    let mut reader = builder().open_file(tar).unwrap();
    let dir = tempfile::tempdir().unwrap();
    let mut opts = ExtractOptions::new();
    opts.add(ExtractOption::Time);

    let writer = writer::Disk::new();
    writer.set_options(&opts).unwrap();
    writer.write(&mut reader, dir.path().to_str()).unwrap();

    let metadata = fs::metadata(dir.path().join(HELLO_NAME)).unwrap();
    assert_eq!(
        metadata.modified().unwrap(),
        UNIX_EPOCH + Duration::from_secs(HELLO_MTIME)
    );
}

#[test]
fn extracting_a_reader_twice() {
    let tar = util::path::fixture("sample.tar.gz");
    let mut reader = builder().open_file(tar).unwrap();
    let dir = tempfile::tempdir().unwrap();
    let writer = writer::Disk::new();
    writer.write(&mut reader, dir.path().to_str()).unwrap();

    let second = writer.write(&mut reader, dir.path().to_str());

    assert!(matches!(second, Err(ArchiveError::HeaderPosition)));
}
